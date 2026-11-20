const musicCatalogService = require('../services/musicCatalogService');

const searchSongsController = async (req, res) => {
  try {
    const { query } = req.query;

    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);

    if (!query || typeof query !== 'string' || !query.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Search query is required',
      });
    }

    const songs = await musicCatalogService(query.trim(), page, limit);

    if (!Number.isInteger(page) || page < 1) {
      return res.status(400).json({
        success: false,
        message: 'Page must be a positive integer',
      });
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
      return res.status(400).json({
        success: false,
        message: 'Limit must be between 1 and 50',
      });
    }

    const catalogResult = await musicCatalogService(
      query.trim(),
      page,
      limit
    );

    return res.status(200).json({
      success: true,
      page: catalogResult.page,
      limit: catalogResult.limit,
      start: catalogResult.start,
      total: catalogResult.total,
      hasMore: catalogResult.hasMore,
      results: catalogResult.results
    });
  } catch (error) {
    console.error('Music search controller error:', error.message);

    return res.status(502).json({
      success: false,
      message: 'Unable to fetch songs from the music provider',
    });
  }
};

module.exports = searchSongsController;
