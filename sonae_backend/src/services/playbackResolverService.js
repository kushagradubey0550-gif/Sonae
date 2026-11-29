const PLAYBACK_API_URL = process.env.PLAYBACK_API_URL; // e.g. http://localhost:3000/api/songs
const PLAYBACK_AUDIO_QUALITY = process.env.PLAYBACK_AUDIO_QUALITY || '320kbps';

const resolvePlaybackSource = async (externalId) => {
  try {
    if (!PLAYBACK_API_URL) {
      const error = new Error('Playback API configuration missing');
      error.statusCode = 500;
      throw error;
    }

    if (!externalId) {
      const error = new Error('Song has no external ID');
      error.statusCode = 400;
      throw error;
    }

    // GET http://localhost:3000/api/songs/<externalId>
    const url = `${PLAYBACK_API_URL.replace(/\/+$/, '')}/${encodeURIComponent(externalId)}`;

    const response = await fetch(url, {
      method: 'GET',
      signal: AbortSignal.timeout(10000)
    });

    if (!response.ok) {
      const error = new Error('Unable to resolve playback source');
      error.statusCode = response.status === 404 ? 404 : 502;
      throw error;
    }

    const result = await response.json();

    // jiosaavn-api returns: { success, data: [ { downloadUrl: [ { quality, url } ] } ] }
    const songData = Array.isArray(result.data) ? result.data[0] : null;
    const downloadUrls = Array.isArray(songData?.downloadUrl) ? songData.downloadUrl : [];

    if (!result.success || downloadUrls.length === 0) {
      const error = new Error('Invalid playback response');
      error.statusCode = 502;
      throw error;
    }

    // Use the requested quality, otherwise fall back to the highest available
    // (the array is ordered lowest -> highest)
    const selected =
      downloadUrls.find((d) => d.quality === PLAYBACK_AUDIO_QUALITY) ||
      downloadUrls[downloadUrls.length - 1];

    const streamUrl = selected?.url;

    if (!streamUrl) {
      const error = new Error('Invalid playback response');
      error.statusCode = 502;
      throw error;
    }

    const parsedUrl = new URL(streamUrl);

    if (parsedUrl.protocol !== 'https:') {
      const error = new Error('Invalid audio stream URL');
      error.statusCode = 502;
      throw error;
    }

    return {
      streamUrl,
      mimeType: 'audio/mp4', // saavn CDN serves AAC in .mp4
      quality: selected.quality,
      expiresAt: null
    };

  } catch (error) {
    console.error('Playback resolver error:', error.message);
    throw error;
  }
};

module.exports = resolvePlaybackSource;