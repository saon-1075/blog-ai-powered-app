const express = require('express');
const { body, validationResult, query } = require('express-validator');
const Post = require('../models/Post');
const User = require('../models/User');
const { authenticateUser, optionalAuth, checkOwnership } = require('../middleware/auth');
const router = express.Router();

// @route   GET /api/posts
// @desc    Get all published posts with pagination and filtering
// @access  Public
router.get('/', [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50'),
  query('category').optional().trim(),
  query('tag').optional().trim(),
  query('search').optional().trim(),
  query('author').optional().isMongoId().withMessage('Invalid author ID')
], optionalAuth, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed',
        errors: errors.array() 
      });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build query
    let query = {
      status: 'published',
      visibility: 'public',
      publishedAt: { $lte: new Date() }
    };

    // Add filters
    if (req.query.category) {
      query.categories = { $in: [req.query.category.toLowerCase()] };
    }

    if (req.query.tag) {
      query.tags = { $in: [req.query.tag.toLowerCase()] };
    }

    if (req.query.author) {
      query.author = req.query.author;
    }

    if (req.query.search) {
      query.$text = { $search: req.query.search };
    }

    // Execute query
    const posts = await Post.find(query)
      .populate('author', 'displayName photoURL')
      .select('-content -comments -aiGenerated')
      .sort({ publishedAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Post.countDocuments(query);
    const totalPages = Math.ceil(total / limit);

    res.json({
      posts,
      pagination: {
        currentPage: page,
        totalPages,
        totalPosts: total,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    });

  } catch (error) {
    console.error('Get posts error:', error.message);
    res.status(500).json({ 
      message: 'Failed to fetch posts',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   GET /api/posts/:slug
// @desc    Get single post by slug
// @access  Public
router.get('/:slug', optionalAuth, async (req, res) => {
  try {
    const post = await Post.findOne({ slug: req.params.slug })
      .populate('author', 'displayName photoURL profile')
      .populate('comments.author', 'displayName photoURL');

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check if user can view this post
    if (post.status !== 'published' || post.visibility === 'private') {
      if (!req.user || (req.user._id.toString() !== post.author._id.toString() && !req.user.isAdmin())) {
        return res.status(404).json({ message: 'Post not found' });
      }
    }

    // Increment views (don't await to avoid blocking)
    post.incrementViews().catch(err => console.error('Failed to increment views:', err));

    res.json({ post });

  } catch (error) {
    console.error('Get post error:', error.message);
    res.status(500).json({ 
      message: 'Failed to fetch post',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   POST /api/posts
// @desc    Create new post
// @access  Private
router.post('/', [
  authenticateUser,
  body('title').trim().isLength({ min: 5, max: 200 }).withMessage('Title must be between 5 and 200 characters'),
  body('content').trim().isLength({ min: 50 }).withMessage('Content must be at least 50 characters'),
  body('excerpt').optional().trim().isLength({ max: 300 }).withMessage('Excerpt must be less than 300 characters'),
  body('categories').optional().isArray().withMessage('Categories must be an array'),
  body('tags').optional().isArray().withMessage('Tags must be an array'),
  body('status').optional().isIn(['draft', 'published']).withMessage('Invalid status'),
  body('visibility').optional().isIn(['public', 'private', 'unlisted']).withMessage('Invalid visibility')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed',
        errors: errors.array() 
      });
    }

    const {
      title,
      content,
      excerpt,
      categories,
      tags,
      status,
      visibility,
      featuredImage,
      seo,
      scheduledFor,
      aiGenerated
    } = req.body;

    // Generate unique slug
    let baseSlug = title.toLowerCase()
      .replace(/[^a-z0-9 -]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim('-');

    let slug = baseSlug;
    let counter = 1;

    while (await Post.findOne({ slug })) {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    const post = new Post({
      title,
      slug,
      content,
      excerpt,
      author: req.user._id,
      categories: categories?.map(cat => cat.toLowerCase()) || [],
      tags: tags?.map(tag => tag.toLowerCase()) || [],
      status: status || 'draft',
      visibility: visibility || 'public',
      featuredImage,
      seo,
      scheduledFor,
      aiGenerated
    });

    await post.save();
    await post.populate('author', 'displayName photoURL');

    // Update user's post count
    await User.findByIdAndUpdate(req.user._id, { $inc: { 'stats.postsCount': 1 } });

    res.status(201).json({
      message: 'Post created successfully',
      post
    });

  } catch (error) {
    console.error('Create post error:', error.message);
    res.status(500).json({ 
      message: 'Failed to create post',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   PUT /api/posts/:id
// @desc    Update post
// @access  Private (Author or Admin)
router.put('/:id', [
  authenticateUser,
  body('title').optional().trim().isLength({ min: 5, max: 200 }).withMessage('Title must be between 5 and 200 characters'),
  body('content').optional().trim().isLength({ min: 50 }).withMessage('Content must be at least 50 characters'),
  body('excerpt').optional().trim().isLength({ max: 300 }).withMessage('Excerpt must be less than 300 characters'),
  body('categories').optional().isArray().withMessage('Categories must be an array'),
  body('tags').optional().isArray().withMessage('Tags must be an array'),
  body('status').optional().isIn(['draft', 'published', 'archived']).withMessage('Invalid status'),
  body('visibility').optional().isIn(['public', 'private', 'unlisted']).withMessage('Invalid visibility')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed',
        errors: errors.array() 
      });
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check ownership
    if (post.author.toString() !== req.user._id.toString() && !req.user.isAdmin()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const {
      title,
      content,
      excerpt,
      categories,
      tags,
      status,
      visibility,
      featuredImage,
      seo,
      scheduledFor
    } = req.body;

    // Update fields
    if (title) post.title = title;
    if (content) post.content = content;
    if (excerpt !== undefined) post.excerpt = excerpt;
    if (categories) post.categories = categories.map(cat => cat.toLowerCase());
    if (tags) post.tags = tags.map(tag => tag.toLowerCase());
    if (status) post.status = status;
    if (visibility) post.visibility = visibility;
    if (featuredImage) post.featuredImage = featuredImage;
    if (seo) post.seo = { ...post.seo, ...seo };
    if (scheduledFor) post.scheduledFor = scheduledFor;

    // Update slug if title changed
    if (title && title !== post.title) {
      let baseSlug = title.toLowerCase()
        .replace(/[^a-z0-9 -]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim('-');

      let slug = baseSlug;
      let counter = 1;

      while (await Post.findOne({ slug, _id: { $ne: post._id } })) {
        slug = `${baseSlug}-${counter}`;
        counter++;
      }

      post.slug = slug;
    }

    await post.save();
    await post.populate('author', 'displayName photoURL');

    res.json({
      message: 'Post updated successfully',
      post
    });

  } catch (error) {
    console.error('Update post error:', error.message);
    res.status(500).json({ 
      message: 'Failed to update post',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   DELETE /api/posts/:id
// @desc    Delete post
// @access  Private (Author or Admin)
router.delete('/:id', authenticateUser, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check ownership
    if (post.author.toString() !== req.user._id.toString() && !req.user.isAdmin()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await Post.findByIdAndDelete(req.params.id);

    // Update user's post count
    await User.findByIdAndUpdate(post.author, { $inc: { 'stats.postsCount': -1 } });

    res.json({ message: 'Post deleted successfully' });

  } catch (error) {
    console.error('Delete post error:', error.message);
    res.status(500).json({ 
      message: 'Failed to delete post',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   POST /api/posts/:id/like
// @desc    Like/unlike post
// @access  Private
router.post('/:id/like', authenticateUser, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const userId = req.user._id;
    const isLiked = post.likes.includes(userId);

    if (isLiked) {
      post.likes.pull(userId);
    } else {
      post.likes.push(userId);
    }

    await post.save();

    res.json({
      message: isLiked ? 'Post unliked' : 'Post liked',
      liked: !isLiked,
      likeCount: post.likes.length
    });

  } catch (error) {
    console.error('Like post error:', error.message);
    res.status(500).json({ 
      message: 'Failed to like post',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   POST /api/posts/:id/comments
// @desc    Add comment to post
// @access  Private
router.post('/:id/comments', [
  authenticateUser,
  body('content').trim().isLength({ min: 1, max: 1000 }).withMessage('Comment must be between 1 and 1000 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed',
        errors: errors.array() 
      });
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const comment = {
      author: req.user._id,
      content: req.body.content
    };

    post.comments.push(comment);
    await post.save();
    await post.populate('comments.author', 'displayName photoURL');

    const newComment = post.comments[post.comments.length - 1];

    res.status(201).json({
      message: 'Comment added successfully',
      comment: newComment
    });

  } catch (error) {
    console.error('Add comment error:', error.message);
    res.status(500).json({ 
      message: 'Failed to add comment',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   GET /api/posts/user/:userId
// @desc    Get posts by user
// @access  Public
router.get('/user/:userId', [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50')
], optionalAuth, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed',
        errors: errors.array() 
      });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const user = await User.findById(req.params.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    let query = { author: req.params.userId };

    // Only show published posts unless it's the author or admin
    if (!req.user || (req.user._id.toString() !== req.params.userId && !req.user.isAdmin())) {
      query.status = 'published';
      query.visibility = 'public';
      query.publishedAt = { $lte: new Date() };
    }

    const posts = await Post.find(query)
      .populate('author', 'displayName photoURL')
      .select('-content -comments')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Post.countDocuments(query);
    const totalPages = Math.ceil(total / limit);

    res.json({
      posts,
      author: {
        id: user._id,
        displayName: user.displayName,
        photoURL: user.photoURL,
        profile: user.profile
      },
      pagination: {
        currentPage: page,
        totalPages,
        totalPosts: total,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    });

  } catch (error) {
    console.error('Get user posts error:', error.message);
    res.status(500).json({ 
      message: 'Failed to fetch user posts',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

module.exports = router;