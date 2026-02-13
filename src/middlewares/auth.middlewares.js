import jwt from "jsonwebtoken";
import asyncHandler from "../utils/asyncHandler.js";
import { User } from "../models/users.model.js";
import ApiError from "../utils/ApiError.js";

const authMiddleware = asyncHandler(async(req, res, next) => {
  let token = req.headers.authorization;
  
  if (token && token.startsWith('Bearer ')) {
    token = token.split(" ")[1];
  } else {
    throw new ApiError(401, "No token provided");
  }
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Support both old (decoded.id) and new (decoded.userId) token formats
    const userId = decoded.userId || decoded.id;
    const user = await User.findById(userId).select('-password -refreshToken');
    
    if (!user) {
      throw new ApiError(401, "User not found");
    }
    
    req.user = user;
    req.userId = user._id; // Add for compatibility with new middleware
    next();
  } catch (error) {
    throw new ApiError(401, "Invalid token");
  }
});

export default authMiddleware;