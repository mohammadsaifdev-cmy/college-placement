import mongoose from 'mongoose';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import Application from '../models/Application.js';
import RecruiterProfile from '../models/RecruiterProfile.js';
import Company from '../models/Company.js';
import { notifyNewMessage } from '../services/notificationService.js';

/**
 * @route   POST /api/messages/conversations
 * @desc    Initiate or retrieve an authorized conversation for a job application
 * @access  Private (Recruiter only)
 */
export const createOrGetConversation = async (req, res, next) => {
  try {
    const user = req.user;

    // 1. Only recruiters can initiate conversations with applicants
    if (user.role !== 'recruiter') {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Only recruiters can initiate candidate conversations.'
      });
    }

    const { applicationId, initialMessage } = req.body;

    if (!applicationId || !mongoose.Types.ObjectId.isValid(applicationId)) {
      return res.status(400).json({
        success: false,
        message: 'A valid Application ID is required to initiate a conversation.'
      });
    }

    // 2. Fetch recruiter profile and verify associated company
    const recruiterProfile = await RecruiterProfile.findOne({ user: user._id });
    if (!recruiterProfile || !recruiterProfile.company) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You must be associated with a company to contact candidates.'
      });
    }

    const company = await Company.findById(recruiterProfile.company);
    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Associated company not found.'
      });
    }

    if (company.verificationStatus !== 'verified') {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Your company must be verified before contacting candidates.'
      });
    }

    // 3. Fetch candidate application
    const application = await Application.findById(applicationId)
      .populate('job')
      .populate('student', 'name email role');

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found.'
      });
    }

    // 4. Validate recruiter ownership/authorization over this candidate's application
    const jobCompanyId = application.job?.company?.toString();
    if (jobCompanyId !== company._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You are not authorized to contact candidates for another company’s job postings.'
      });
    }

    const studentUser = application.student;
    if (!studentUser) {
      return res.status(400).json({
        success: false,
        message: 'Application does not have an associated student user.'
      });
    }

    // 5. Check if conversation already exists for this application
    let conversation = await Conversation.findOne({ application: application._id });

    if (conversation) {
      // Ensure current recruiter is in participants if not already
      const hasRecruiter = conversation.participants.some((p) => p.equals(user._id));
      if (!hasRecruiter) {
        conversation.participants.push(user._id);
        await conversation.save();
      }

      // If initialMessage was provided, post it
      if (initialMessage && typeof initialMessage === 'string' && initialMessage.trim().length > 0) {
        const messageContent = initialMessage.trim();
        const msg = await Message.create({
          conversation: conversation._id,
          sender: user._id,
          recipient: studentUser._id,
          content: messageContent
        });

        conversation.lastMessage = {
          text: messageContent,
          sender: user._id,
          sentAt: new Date()
        };
        await conversation.save();

        await notifyNewMessage({
          conversation,
          message: msg,
          senderUser: user,
          recipientId: studentUser._id
        });
      }

      const populated = await Conversation.findById(conversation._id)
        .populate('participants', 'name email role')
        .populate('job', 'title location status')
        .populate('company', 'companyName location website')
        .populate('application', 'status appliedAt')
        .populate('lastMessage.sender', 'name role');

      return res.status(200).json({
        success: true,
        message: 'Existing conversation retrieved.',
        conversation: populated,
        isNew: false
      });
    }

    // 6. Create new conversation
    conversation = new Conversation({
      participants: [user._id, studentUser._id],
      job: application.job._id,
      application: application._id,
      company: company._id
    });

    await conversation.save();

    // 7. If initial message provided, create it
    if (initialMessage && typeof initialMessage === 'string' && initialMessage.trim().length > 0) {
      const messageContent = initialMessage.trim();
      const msg = await Message.create({
        conversation: conversation._id,
        sender: user._id,
        recipient: studentUser._id,
        content: messageContent
      });

      conversation.lastMessage = {
        text: messageContent,
        sender: user._id,
        sentAt: new Date()
      };
      await conversation.save();

      await notifyNewMessage({
        conversation,
        message: msg,
        senderUser: user,
        recipientId: studentUser._id
      });
    }

    const populated = await Conversation.findById(conversation._id)
      .populate('participants', 'name email role')
      .populate('job', 'title location status')
      .populate('company', 'companyName location website')
      .populate('application', 'status appliedAt')
      .populate('lastMessage.sender', 'name role');

    return res.status(201).json({
      success: true,
      message: 'Conversation initiated successfully.',
      conversation: populated,
      isNew: true
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/messages/conversations
 * @desc    Get all conversations where current user is a participant
 * @access  Private
 */
export const getUserConversations = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const filter = { participants: userId };

    const total = await Conversation.countDocuments(filter);
    const conversations = await Conversation.find(filter)
      .populate('participants', 'name email role')
      .populate('job', 'title location status')
      .populate('company', 'companyName location website')
      .populate('application', 'status appliedAt')
      .populate('lastMessage.sender', 'name role')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit);

    // Compute unread count per conversation for this user
    const conversationsWithUnread = await Promise.all(
      conversations.map(async (conv) => {
        const unreadCount = await Message.countDocuments({
          conversation: conv._id,
          recipient: userId,
          isRead: false
        });
        const convObj = conv.toObject();
        convObj.unreadCount = unreadCount;
        return convObj;
      })
    );

    const totalPages = Math.ceil(total / limit) || (total === 0 ? 0 : 1);

    return res.status(200).json({
      success: true,
      conversations: conversationsWithUnread,
      page,
      limit,
      total,
      totalPages
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/messages/conversations/:id
 * @desc    Get conversation details by ID with participant check
 * @access  Private
 */
export const getConversationDetails = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid conversation ID format.'
      });
    }

    const conversation = await Conversation.findById(id)
      .populate('participants', 'name email role')
      .populate('job', 'title location status company')
      .populate('company', 'companyName website location')
      .populate('application', 'status appliedAt')
      .populate('lastMessage.sender', 'name role');

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found.'
      });
    }

    // Participant authorization check
    const isParticipant = conversation.participants.some((p) => p._id.equals(userId));
    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You are not an authorized participant in this conversation.'
      });
    }

    const unreadCount = await Message.countDocuments({
      conversation: conversation._id,
      recipient: userId,
      isRead: false
    });

    const convObj = conversation.toObject();
    convObj.unreadCount = unreadCount;

    return res.status(200).json({
      success: true,
      conversation: convObj
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/messages/conversations/:id/messages
 * @desc    Get messages inside a conversation with participant check
 * @access  Private
 */
export const getConversationMessages = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid conversation ID format.'
      });
    }

    const conversation = await Conversation.findById(id);
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found.'
      });
    }

    // Participant authorization check
    const isParticipant = conversation.participants.some((p) => p.equals(userId));
    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You are not authorized to view messages in this conversation.'
      });
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const skip = (page - 1) * limit;

    const filter = { conversation: conversation._id };

    const total = await Message.countDocuments(filter);
    const messages = await Message.find(filter)
      .populate('sender', 'name email role')
      .populate('recipient', 'name email role')
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(limit);

    const totalPages = Math.ceil(total / limit) || (total === 0 ? 0 : 1);

    return res.status(200).json({
      success: true,
      messages,
      page,
      limit,
      total,
      totalPages
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/messages/conversations/:id/messages
 * @desc    Send a message within an existing authorized conversation
 * @access  Private (Participant only)
 */
export const sendMessage = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid conversation ID format.'
      });
    }

    const conversation = await Conversation.findById(id);
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found.'
      });
    }

    // Authorization: User must be a participant in the conversation
    const isParticipant = conversation.participants.some((p) => p.equals(userId));
    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You are not authorized to send messages in this conversation.'
      });
    }

    const { content } = req.body;
    if (!content || typeof content !== 'string' || content.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Message content cannot be empty.'
      });
    }

    const trimmedContent = content.trim();
    if (trimmedContent.length > 3000) {
      return res.status(400).json({
        success: false,
        message: 'Message content cannot exceed 3000 characters.'
      });
    }

    // Strictly resolve recipient from conversation participants; client cannot specify recipient
    const recipientId = conversation.participants.find((p) => !p.equals(userId));
    if (!recipientId) {
      return res.status(400).json({
        success: false,
        message: 'Unable to resolve message recipient in this conversation.'
      });
    }

    // Sender identity is strictly derived from session (req.user._id); ignore any request body sender
    const message = await Message.create({
      conversation: conversation._id,
      sender: userId,
      recipient: recipientId,
      content: trimmedContent
    });

    conversation.lastMessage = {
      text: trimmedContent,
      sender: userId,
      sentAt: new Date()
    };
    conversation.updatedAt = new Date();
    await conversation.save();

    // Trigger notification to recipient
    await notifyNewMessage({
      conversation,
      message,
      senderUser: req.user,
      recipientId
    });

    const populated = await Message.findById(message._id)
      .populate('sender', 'name email role')
      .populate('recipient', 'name email role');

    return res.status(201).json({
      success: true,
      message: populated,
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/messages/conversations/:id/read
 * @desc    Mark all messages in a conversation sent to current user as read
 * @access  Private (Participant only)
 */
export const markConversationMessagesAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid conversation ID format.'
      });
    }

    const conversation = await Conversation.findById(id);
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found.'
      });
    }

    const isParticipant = conversation.participants.some((p) => p.equals(userId));
    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You are not authorized to access this conversation.'
      });
    }

    const result = await Message.updateMany(
      { conversation: conversation._id, recipient: userId, isRead: false },
      { $set: { isRead: true, readAt: new Date() } }
    );

    return res.status(200).json({
      success: true,
      message: 'Conversation messages marked as read.',
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/messages/unread-count
 * @desc    Get total unread message count for the authenticated user
 * @access  Private
 */
export const getUnreadMessageCount = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const unreadCount = await Message.countDocuments({
      recipient: userId,
      isRead: false
    });

    return res.status(200).json({
      success: true,
      unreadCount
    });
  } catch (error) {
    next(error);
  }
};
