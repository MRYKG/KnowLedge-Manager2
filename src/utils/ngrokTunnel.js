import ngrok from 'ngrok';

let currentUrl = null;

export const startNgrokTunnel = async (port = 3001) => {
  try {
    if (currentUrl) {
      console.log('Ngrok tunnel already running:', currentUrl);
      return currentUrl;
    }

    const url = await ngrok.connect({
      addr: port,
      proto: 'http'
    });

    currentUrl = url;
    console.log(`✅ Ngrok tunnel started: ${url}`);
    return url;
  } catch (error) {
    console.error('Failed to start ngrok tunnel:', error);
    throw error;
  }
};

export const stopNgrokTunnel = async () => {
  try {
    await ngrok.disconnect();
    await ngrok.kill();
    currentUrl = null;
    console.log('✅ Ngrok tunnel stopped');
  } catch (error) {
    console.error('Failed to stop ngrok tunnel:', error);
  }
};

export const getNgrokUrl = () => currentUrl;
