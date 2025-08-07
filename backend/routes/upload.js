const express = require('express');
const multer = require('multer');
const ImageKit = require('imagekit');
const { body, validationResult } = require('express-validator');
const { authenticateUser } = require('../middleware/auth');
const router = express.Router();

// Initialize ImageKit
const imagekit = new ImageKit({
  publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
  privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
  urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT || 'https://ik.imagekit.io/your-imagekit-id'
});

// Configure multer for memory storage
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    // Check file type
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  }
});

// @route   POST /api/upload/image
// @desc    Upload single image to ImageKit
// @access  Private
router.post('/image', authenticateUser, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No image file provided' });
    }

    const { originalname, buffer, mimetype } = req.file;
    const { folder = 'blog-images', fileName, tags } = req.body;

    // Generate unique filename if not provided
    const timestamp = Date.now();
    const finalFileName = fileName || `${timestamp}-${originalname}`;

    // Upload to ImageKit
    const uploadResponse = await imagekit.upload({
      file: buffer,
      fileName: finalFileName,
      folder: folder,
      tags: tags ? tags.split(',').map(tag => tag.trim()) : ['blog', 'upload'],
      useUniqueFileName: true,
      responseFields: ['url', 'thumbnailUrl', 'fileId', 'name', 'size', 'filePath']
    });

    res.json({
      success: true,
      message: 'Image uploaded successfully',
      image: {
        url: uploadResponse.url,
        thumbnailUrl: uploadResponse.thumbnailUrl,
        fileId: uploadResponse.fileId,
        name: uploadResponse.name,
        size: uploadResponse.size,
        filePath: uploadResponse.filePath,
        uploadedAt: new Date()
      }
    });

  } catch (error) {
    console.error('Image upload error:', error.message);
    res.status(500).json({ 
      message: 'Failed to upload image',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Upload service temporarily unavailable'
    });
  }
});

// @route   POST /api/upload/multiple
// @desc    Upload multiple images to ImageKit
// @access  Private
router.post('/multiple', authenticateUser, upload.array('images', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'No image files provided' });
    }

    const { folder = 'blog-images', tags } = req.body;
    const uploadPromises = [];

    req.files.forEach((file, index) => {
      const timestamp = Date.now();
      const fileName = `${timestamp}-${index}-${file.originalname}`;

      const uploadPromise = imagekit.upload({
        file: file.buffer,
        fileName: fileName,
        folder: folder,
        tags: tags ? tags.split(',').map(tag => tag.trim()) : ['blog', 'upload'],
        useUniqueFileName: true,
        responseFields: ['url', 'thumbnailUrl', 'fileId', 'name', 'size', 'filePath']
      });

      uploadPromises.push(uploadPromise);
    });

    const uploadResults = await Promise.all(uploadPromises);

    const images = uploadResults.map(result => ({
      url: result.url,
      thumbnailUrl: result.thumbnailUrl,
      fileId: result.fileId,
      name: result.name,
      size: result.size,
      filePath: result.filePath,
      uploadedAt: new Date()
    }));

    res.json({
      success: true,
      message: `${images.length} images uploaded successfully`,
      images
    });

  } catch (error) {
    console.error('Multiple image upload error:', error.message);
    res.status(500).json({ 
      message: 'Failed to upload images',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Upload service temporarily unavailable'
    });
  }
});

// @route   DELETE /api/upload/:fileId
// @desc    Delete image from ImageKit
// @access  Private
router.delete('/:fileId', authenticateUser, async (req, res) => {
  try {
    const { fileId } = req.params;

    await imagekit.deleteFile(fileId);

    res.json({
      success: true,
      message: 'Image deleted successfully'
    });

  } catch (error) {
    console.error('Image delete error:', error.message);
    res.status(500).json({ 
      message: 'Failed to delete image',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Delete service temporarily unavailable'
    });
  }
});

// @route   GET /api/upload/list
// @desc    List uploaded images with pagination
// @access  Private
router.get('/list', authenticateUser, async (req, res) => {
  try {
    const { skip = 0, limit = 20, searchQuery, tags } = req.query;

    const listOptions = {
      skip: parseInt(skip),
      limit: parseInt(limit),
      sort: 'DESC_CREATED'
    };

    if (searchQuery) {
      listOptions.searchQuery = searchQuery;
    }

    if (tags) {
      listOptions.tags = tags.split(',').map(tag => tag.trim());
    }

    const result = await imagekit.listFiles(listOptions);

    const images = result.map(file => ({
      fileId: file.fileId,
      name: file.name,
      url: file.url,
      thumbnailUrl: file.thumbnailUrl,
      size: file.size,
      filePath: file.filePath,
      tags: file.tags,
      createdAt: file.createdAt,
      updatedAt: file.updatedAt
    }));

    res.json({
      success: true,
      images,
      pagination: {
        skip: parseInt(skip),
        limit: parseInt(limit),
        total: images.length
      }
    });

  } catch (error) {
    console.error('List images error:', error.message);
    res.status(500).json({ 
      message: 'Failed to list images',
      error: process.env.NODE_ENV === 'development' ? error.message : 'List service temporarily unavailable'
    });
  }
});

// @route   POST /api/upload/transform
// @desc    Get transformed image URL
// @access  Private
router.post('/transform', [
  authenticateUser,
  body('url').isURL().withMessage('Valid image URL is required'),
  body('transformations').isArray().withMessage('Transformations must be an array')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed',
        errors: errors.array() 
      });
    }

    const { url, transformations } = req.body;

    // Generate transformed URL
    const transformedUrl = imagekit.url({
      src: url,
      transformation: transformations
    });

    res.json({
      success: true,
      originalUrl: url,
      transformedUrl,
      transformations
    });

  } catch (error) {
    console.error('Image transform error:', error.message);
    res.status(500).json({ 
      message: 'Failed to transform image',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Transform service temporarily unavailable'
    });
  }
});

// @route   GET /api/upload/auth-params
// @desc    Get ImageKit authentication parameters for client-side upload
// @access  Private
router.get('/auth-params', authenticateUser, (req, res) => {
  try {
    const authenticationParameters = imagekit.getAuthenticationParameters();
    
    res.json({
      success: true,
      ...authenticationParameters,
      publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
      urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT
    });

  } catch (error) {
    console.error('Get auth params error:', error.message);
    res.status(500).json({ 
      message: 'Failed to get authentication parameters',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Auth service temporarily unavailable'
    });
  }
});

// Error handling middleware for multer
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'File too large. Maximum size is 10MB.' });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ message: 'Too many files. Maximum is 10 files.' });
    }
  }
  
  if (error.message === 'Only image files are allowed') {
    return res.status(400).json({ message: error.message });
  }

  next(error);
});

module.exports = router;