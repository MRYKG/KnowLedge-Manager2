import { verifyAccessToken, verifyRefreshToken, generateAccessToken, revokeRefreshToken, generateRefreshToken } from '../utils/jwtUtils.js';
import { RefreshToken } from '../models/RefreshToken.js';

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ 
        success: false, 
        message: 'Access token required' 
      });
    }

    const token = authHeader.split(' ')[1];
    
    try {
      // Try to verify the access token first
      const decoded = verifyAccessToken(token);
      req.userId = decoded.userId;
      next();
    } catch (tokenError) {
      // Check if the token is expired (not just invalid)
      if (tokenError.message.includes('expired')) {
        console.log('Access token expired, attempting to refresh...');
        
        // Try to refresh using the refresh token from cookies
        const refreshToken = req.cookies?.refreshToken;
        
        if (!refreshToken) {
          return res.status(401).json({ 
            success: false, 
            message: 'Access token expired and no refresh token available',
            code: 'TOKEN_EXPIRED_NO_REFRESH'
          });
        }

        try {
          // Verify the refresh token
          const refreshDecoded = await verifyRefreshToken(refreshToken);
          
          // Revoke old refresh token  
          await revokeRefreshToken(refreshToken);
          
          // Generate new tokens
          const newAccessToken = generateAccessToken(refreshDecoded.userId);
          const newRefreshToken = await generateRefreshToken(refreshDecoded.userId);
          
          // Set new refresh token in cookie
          res.cookie('refreshToken', newRefreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'Strict',
            maxAge: 7 * 24 * 60 * 60 * 1000
          });
          
          // Attach new access token to response header for client to use
          res.set('Authorization', `Bearer ${newAccessToken}`);
          res.set('X-New-Access-Token', newAccessToken);
          
          // Continue with the request using the new token
          req.userId = refreshDecoded.userId;
          req.newAccessToken = newAccessToken;
          next();
        } catch (refreshTokenError) {
          console.error('Refresh token verification failed:', refreshTokenError.message);
          return res.status(401).json({ 
            success: false, 
            message: 'Refresh token invalid or expired. Please login again.',
            code: 'REFRESH_TOKEN_FAILED'
          });
        }
      } else {
        // Token is invalid (not just expired)
        return res.status(401).json({ 
          success: false, 
          message: 'Invalid access token',
          code: 'INVALID_TOKEN'
        });
      }
    }
  } catch (error) {
    console.error('Authentication error:', error);
    return res.status(500).json({ 
      success: false, 
      message: 'Internal server error during authentication'
    });
  }
};
