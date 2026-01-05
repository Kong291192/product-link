/**
 * Utility functions for video URL parsing and embed generation
 */

/**
 * Parse video ID from various platform URLs
 * @param {string} url - The video URL to parse
 * @returns {object|null} - Object containing platform and videoId, or null if invalid
 */
function parseVideoUrl(url) {
  if (!url) return null;

  // YouTube
  if (url.includes('youtube.com') || url.includes('youtu.be')) {
    const match = url.match(/(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    if (match) {
      return { platform: 'youtube', videoId: match[1] };
    }
  }

  // TikTok
  if (url.includes('tiktok.com')) {
    const match = url.match(/tiktok\.com\/@[^\/]+\/video\/(\d+)/);
    if (match) {
      return { platform: 'tiktok', videoId: match[1] };
    }
    // Handle TikTok share URLs
    const shareMatch = url.match(/vm\.tiktok\.com\/([^\/]+)/);
    if (shareMatch) {
      return { platform: 'tiktok', videoId: shareMatch[1] };
    }
  }

  // Instagram
  if (url.includes('instagram.com')) {
    const match = url.match(/instagram\.com\/(?:p|reel)\/([^\/\?]+)/);
    if (match) {
      return { platform: 'instagram', videoId: match[1] };
    }
  }

  // Facebook
  if (url.includes('facebook.com')) {
    const match = url.match(/facebook\.com\/(?:[^\/\n\s]+\/videos\/|[^\/\n\s]+\/posts\/|watch\?v=)(\d+)/);
    if (match) {
      return { platform: 'facebook', videoId: match[1] };
    }
  }

  // Twitter/X
  if (url.includes('twitter.com') || url.includes('x.com')) {
    const match = url.match(/(?:twitter\.com|x\.com)\/[^\/]+\/status\/(\d+)/);
    if (match) {
      return { platform: 'twitter', videoId: match[1] };
    }
  }

  // Vimeo
  if (url.includes('vimeo.com')) {
    const match = url.match(/vimeo\.com\/(\d+)/);
    if (match) {
      return { platform: 'vimeo', videoId: match[1] };
    }
  }

  return null;
}

/**
 * Generate embed URL for a given video URL
 * @param {string} url - The video URL
 * @returns {string|null} - Embed URL or null if invalid
 */
function generateEmbedUrl(url) {
  const parsed = parseVideoUrl(url);
  if (!parsed) return null;

  switch (parsed.platform) {
    case 'youtube':
      return `https://www.youtube.com/embed/${parsed.videoId}`;
    case 'tiktok':
      // Note: TikTok embeds require special handling and may not work directly
      return `https://www.tiktok.com/embed/${parsed.videoId}`;
    case 'instagram':
      return `https://www.instagram.com/p/${parsed.videoId}/embed`;
    case 'facebook':
      return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}`;
    case 'twitter':
      return `https://platform.twitter.com/embed/Tweet.html?conversation=none&dnt=true&id=${parsed.videoId}`;
    case 'vimeo':
      return `https://player.vimeo.com/video/${parsed.videoId}`;
    default:
      return null;
  }
}

/**
 * Get platform name from URL
 * @param {string} url - The video URL
 * @returns {string|null} - Platform name or null if not recognized
 */
function getPlatformFromUrl(url) {
  if (!url) return null;

  if (url.includes('youtube.com') || url.includes('youtu.be')) return 'youtube';
  if (url.includes('tiktok.com')) return 'tiktok';
  if (url.includes('instagram.com')) return 'instagram';
  if (url.includes('facebook.com')) return 'facebook';
  if (url.includes('twitter.com') || url.includes('x.com')) return 'twitter';
  if (url.includes('vimeo.com')) return 'vimeo';

  return null;
}

/**
 * Get thumbnail URL for a video
 * @param {string} url - The video URL
 * @returns {string|null} - Thumbnail URL or null if not available
 */
function getVideoThumbnail(url) {
  const parsed = parseVideoUrl(url);
  if (!parsed) return null;

  switch (parsed.platform) {
    case 'youtube':
      return `https://img.youtube.com/vi/${parsed.videoId}/maxresdefault.jpg`;
    case 'tiktok':
      // TikTok doesn't provide direct thumbnail access, so we return null
      return null;
    case 'instagram':
      // Instagram requires API access for thumbnails, return null
      return null;
    case 'facebook':
      // Facebook requires API access for thumbnails, return null
      return null;
    case 'twitter':
      // Twitter requires API access for thumbnails, return null
      return null;
    case 'vimeo':
      // Vimeo requires API access for thumbnails, return null
      return null;
    default:
      return null;
  }
}

module.exports = {
  parseVideoUrl,
  generateEmbedUrl,
  getPlatformFromUrl,
  getVideoThumbnail
};