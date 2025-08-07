const express = require('express');
const { body, validationResult } = require('express-validator');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { authenticateUser } = require('../middleware/auth');
const router = express.Router();

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// @route   POST /api/ai/generate-content
// @desc    Generate blog content using Gemini AI
// @access  Private
router.post('/generate-content', [
  authenticateUser,
  body('prompt').trim().isLength({ min: 10, max: 1000 }).withMessage('Prompt must be between 10 and 1000 characters'),
  body('type').optional().isIn(['title', 'content', 'excerpt', 'outline']).withMessage('Invalid content type'),
  body('tone').optional().isIn(['professional', 'casual', 'friendly', 'formal', 'creative']).withMessage('Invalid tone'),
  body('length').optional().isIn(['short', 'medium', 'long']).withMessage('Invalid length')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed',
        errors: errors.array() 
      });
    }

    const { prompt, type = 'content', tone = 'professional', length = 'medium' } = req.body;

    // Build the AI prompt based on type
    let aiPrompt = '';
    
    switch (type) {
      case 'title':
        aiPrompt = `Generate 5 engaging blog post titles based on this topic: "${prompt}". Make them SEO-friendly and attention-grabbing. Tone: ${tone}`;
        break;
      case 'content':
        const lengthGuide = {
          short: '300-500 words',
          medium: '800-1200 words',
          long: '1500-2500 words'
        };
        aiPrompt = `Write a comprehensive blog post about: "${prompt}". 
        Length: ${lengthGuide[length]}
        Tone: ${tone}
        Include:
        - Engaging introduction
        - Well-structured main content with subheadings
        - Practical examples or tips
        - Compelling conclusion
        - Use HTML formatting for better readability`;
        break;
      case 'excerpt':
        aiPrompt = `Write a compelling 2-3 sentence excerpt/summary for a blog post about: "${prompt}". Make it engaging and encourage readers to read more. Tone: ${tone}`;
        break;
      case 'outline':
        aiPrompt = `Create a detailed blog post outline for: "${prompt}". Include:
        - Main title
        - Introduction points
        - 5-7 main sections with subpoints
        - Conclusion points
        Tone: ${tone}`;
        break;
      default:
        aiPrompt = prompt;
    }

    // Get the generative model
    const model = genAI.getGenerativeModel({ model: "gemini-pro" });

    // Generate content
    const result = await model.generateContent(aiPrompt);
    const response = await result.response;
    const generatedText = response.text();

    res.json({
      success: true,
      content: generatedText,
      type,
      prompt: prompt,
      metadata: {
        tone,
        length,
        generatedAt: new Date(),
        model: 'gemini-pro'
      }
    });

  } catch (error) {
    console.error('AI content generation error:', error.message);
    res.status(500).json({ 
      message: 'Failed to generate content',
      error: process.env.NODE_ENV === 'development' ? error.message : 'AI service temporarily unavailable'
    });
  }
});

// @route   POST /api/ai/improve-content
// @desc    Improve existing content using Gemini AI
// @access  Private
router.post('/improve-content', [
  authenticateUser,
  body('content').trim().isLength({ min: 50 }).withMessage('Content must be at least 50 characters'),
  body('improvementType').isIn(['grammar', 'readability', 'seo', 'engagement', 'structure']).withMessage('Invalid improvement type')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed',
        errors: errors.array() 
      });
    }

    const { content, improvementType } = req.body;

    let aiPrompt = '';
    
    switch (improvementType) {
      case 'grammar':
        aiPrompt = `Please review and correct any grammar, spelling, and punctuation errors in the following text. Maintain the original tone and meaning:\n\n${content}`;
        break;
      case 'readability':
        aiPrompt = `Please improve the readability of the following text by simplifying complex sentences, improving flow, and making it more engaging for readers:\n\n${content}`;
        break;
      case 'seo':
        aiPrompt = `Please optimize the following content for SEO by improving keyword usage, adding relevant subheadings, and enhancing meta-friendly elements:\n\n${content}`;
        break;
      case 'engagement':
        aiPrompt = `Please make the following content more engaging by adding compelling hooks, interesting examples, and a more conversational tone:\n\n${content}`;
        break;
      case 'structure':
        aiPrompt = `Please improve the structure and organization of the following content by adding clear headings, better paragraph breaks, and logical flow:\n\n${content}`;
        break;
    }

    const model = genAI.getGenerativeModel({ model: "gemini-pro" });
    const result = await model.generateContent(aiPrompt);
    const response = await result.response;
    const improvedContent = response.text();

    res.json({
      success: true,
      originalContent: content,
      improvedContent,
      improvementType,
      metadata: {
        improvedAt: new Date(),
        model: 'gemini-pro'
      }
    });

  } catch (error) {
    console.error('AI content improvement error:', error.message);
    res.status(500).json({ 
      message: 'Failed to improve content',
      error: process.env.NODE_ENV === 'development' ? error.message : 'AI service temporarily unavailable'
    });
  }
});

// @route   POST /api/ai/generate-tags
// @desc    Generate relevant tags for content
// @access  Private
router.post('/generate-tags', [
  authenticateUser,
  body('content').trim().isLength({ min: 50 }).withMessage('Content must be at least 50 characters'),
  body('maxTags').optional().isInt({ min: 3, max: 15 }).withMessage('Max tags must be between 3 and 15')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed',
        errors: errors.array() 
      });
    }

    const { content, maxTags = 8 } = req.body;

    const aiPrompt = `Analyze the following blog post content and generate ${maxTags} relevant, SEO-friendly tags. Return only the tags as a comma-separated list, no additional text:\n\n${content}`;

    const model = genAI.getGenerativeModel({ model: "gemini-pro" });
    const result = await model.generateContent(aiPrompt);
    const response = await result.response;
    const tagsText = response.text();

    // Parse tags from response
    const tags = tagsText
      .split(',')
      .map(tag => tag.trim().toLowerCase())
      .filter(tag => tag.length > 0)
      .slice(0, maxTags);

    res.json({
      success: true,
      tags,
      metadata: {
        generatedAt: new Date(),
        model: 'gemini-pro'
      }
    });

  } catch (error) {
    console.error('AI tag generation error:', error.message);
    res.status(500).json({ 
      message: 'Failed to generate tags',
      error: process.env.NODE_ENV === 'development' ? error.message : 'AI service temporarily unavailable'
    });
  }
});

// @route   POST /api/ai/generate-seo
// @desc    Generate SEO meta title and description
// @access  Private
router.post('/generate-seo', [
  authenticateUser,
  body('title').trim().isLength({ min: 5, max: 200 }).withMessage('Title must be between 5 and 200 characters'),
  body('content').trim().isLength({ min: 50 }).withMessage('Content must be at least 50 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed',
        errors: errors.array() 
      });
    }

    const { title, content } = req.body;

    const aiPrompt = `Based on the following blog post title and content, generate:
    1. An SEO-optimized meta title (50-60 characters)
    2. An SEO-optimized meta description (150-160 characters)
    3. 5-8 relevant keywords

    Title: ${title}
    Content: ${content.substring(0, 1000)}...

    Format your response as:
    Meta Title: [title]
    Meta Description: [description]
    Keywords: [keyword1, keyword2, keyword3, ...]`;

    const model = genAI.getGenerativeModel({ model: "gemini-pro" });
    const result = await model.generateContent(aiPrompt);
    const response = await result.response;
    const seoText = response.text();

    // Parse the response
    const metaTitleMatch = seoText.match(/Meta Title:\s*(.+)/i);
    const metaDescMatch = seoText.match(/Meta Description:\s*(.+)/i);
    const keywordsMatch = seoText.match(/Keywords:\s*(.+)/i);

    const seoData = {
      metaTitle: metaTitleMatch ? metaTitleMatch[1].trim() : title,
      metaDescription: metaDescMatch ? metaDescMatch[1].trim() : '',
      keywords: keywordsMatch ? 
        keywordsMatch[1].split(',').map(k => k.trim()).filter(k => k.length > 0) : []
    };

    res.json({
      success: true,
      seo: seoData,
      metadata: {
        generatedAt: new Date(),
        model: 'gemini-pro'
      }
    });

  } catch (error) {
    console.error('AI SEO generation error:', error.message);
    res.status(500).json({ 
      message: 'Failed to generate SEO data',
      error: process.env.NODE_ENV === 'development' ? error.message : 'AI service temporarily unavailable'
    });
  }
});

// @route   POST /api/ai/chat
// @desc    Chat with AI for writing assistance
// @access  Private
router.post('/chat', [
  authenticateUser,
  body('message').trim().isLength({ min: 1, max: 500 }).withMessage('Message must be between 1 and 500 characters'),
  body('context').optional().trim().isLength({ max: 2000 }).withMessage('Context must be less than 2000 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed',
        errors: errors.array() 
      });
    }

    const { message, context } = req.body;

    let aiPrompt = `You are a helpful writing assistant for bloggers. Please provide helpful, concise advice.`;
    
    if (context) {
      aiPrompt += ` Context: ${context}`;
    }
    
    aiPrompt += `\n\nUser question: ${message}`;

    const model = genAI.getGenerativeModel({ model: "gemini-pro" });
    const result = await model.generateContent(aiPrompt);
    const response = await result.response;
    const aiResponse = response.text();

    res.json({
      success: true,
      response: aiResponse,
      metadata: {
        respondedAt: new Date(),
        model: 'gemini-pro'
      }
    });

  } catch (error) {
    console.error('AI chat error:', error.message);
    res.status(500).json({ 
      message: 'Failed to get AI response',
      error: process.env.NODE_ENV === 'development' ? error.message : 'AI service temporarily unavailable'
    });
  }
});

module.exports = router;