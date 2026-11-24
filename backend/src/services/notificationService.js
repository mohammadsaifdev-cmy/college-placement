import Notification from '../models/Notification.js';
import StudentProfile from '../models/StudentProfile.js';
import { evaluateEligibility } from './eligibilityService.js';

/**
 * Safely create a single notification without throwing errors to caller
 */
export const createNotification = async ({
  recipient,
  type,
  title,
  message,
  relatedEntity = { entityType: null, entityId: null }
}) => {
  try {
    if (!recipient || !type || !title || !message) {
      return null;
    }

    const notification = await Notification.create({
      recipient,
      type,
      title,
      message,
      relatedEntity
    });

    return notification;
  } catch (error) {
    console.error('Failed to create notification safely:', error.message);
    return null;
  }
};

/**
 * Trigger notifications upon student job application submission
 */
export const notifyApplicationSubmitted = async ({ application, studentUser, job, company }) => {
  try {
    // 1. Notify recruiter(s)
    const recruiterIds = new Set();
    if (job?.createdBy) {
      recruiterIds.add(job.createdBy.toString());
    }
    if (Array.isArray(company?.recruiters)) {
      company.recruiters.forEach((r) => {
        const id = r?._id ? r._id.toString() : r?.toString();
        if (id) recruiterIds.add(id);
      });
    }

    const studentName = studentUser?.name || 'A candidate';
    const jobTitle = job?.title || 'Job Opening';

    for (const recId of recruiterIds) {
      await createNotification({
        recipient: recId,
        type: 'application_submitted',
        title: `New Application: ${jobTitle}`,
        message: `${studentName} has submitted an application for "${jobTitle}".`,
        relatedEntity: {
          entityType: 'Application',
          entityId: application._id
        }
      });
    }

    // 2. Notify student confirmation
    if (studentUser?._id) {
      await createNotification({
        recipient: studentUser._id,
        type: 'application_submitted',
        title: 'Application Submitted',
        message: `Your application for "${jobTitle}" has been successfully submitted.`,
        relatedEntity: {
          entityType: 'Application',
          entityId: application._id
        }
      });
    }
  } catch (error) {
    console.error('Error in notifyApplicationSubmitted:', error.message);
  }
};

/**
 * Trigger notification when recruiter updates application status
 */
export const notifyApplicationStatusChanged = async ({
  application,
  newStatus,
  reason = '',
  studentId,
  jobTitle = 'Job Application'
}) => {
  try {
    if (!studentId) return;

    const friendlyStatus = (newStatus || '').replace('_', ' ');
    const noteText = reason ? ` (Note: ${reason})` : '';

    await createNotification({
      recipient: studentId,
      type: 'application_status_changed',
      title: 'Application Status Updated',
      message: `Your application for "${jobTitle}" has been updated to "${friendlyStatus}"${noteText}.`,
      relatedEntity: {
        entityType: 'Application',
        entityId: application._id
      }
    });
  } catch (error) {
    console.error('Error in notifyApplicationStatusChanged:', error.message);
  }
};

/**
 * Trigger notification when student withdraws application
 */
export const notifyApplicationWithdrawn = async ({ application, studentUser, job, recruiterId }) => {
  try {
    const studentName = studentUser?.name || 'Candidate';
    const jobTitle = job?.title || 'Job Opening';

    // 1. Notify recruiter
    const targetRecruiter = recruiterId || job?.createdBy;
    if (targetRecruiter) {
      await createNotification({
        recipient: targetRecruiter,
        type: 'application_withdrawn',
        title: 'Application Withdrawn',
        message: `${studentName} has withdrawn their application for "${jobTitle}".`,
        relatedEntity: {
          entityType: 'Application',
          entityId: application._id
        }
      });
    }

    // 2. Notify student confirmation
    if (studentUser?._id) {
      await createNotification({
        recipient: studentUser._id,
        type: 'application_withdrawn',
        title: 'Application Withdrawn',
        message: `You have successfully withdrawn your application for "${jobTitle}".`,
        relatedEntity: {
          entityType: 'Application',
          entityId: application._id
        }
      });
    }
  } catch (error) {
    console.error('Error in notifyApplicationWithdrawn:', error.message);
  }
};

/**
 * Trigger notification when a user receives a new message
 */
export const notifyNewMessage = async ({ conversation, message, senderUser, recipientId }) => {
  try {
    if (!recipientId || !senderUser) return;

    const senderName = senderUser.name || 'A user';
    const preview =
      message.content.length > 80 ? `${message.content.substring(0, 77)}...` : message.content;

    await createNotification({
      recipient: recipientId,
      type: 'new_message',
      title: `New Message from ${senderName}`,
      message: preview,
      relatedEntity: {
        entityType: 'Conversation',
        entityId: conversation._id
      }
    });
  } catch (error) {
    console.error('Error in notifyNewMessage:', error.message);
  }
};

/**
 * Trigger notification when a job is published to notify eligible students
 */
export const notifyJobPublished = async (job) => {
  try {
    if (!job || job.status !== 'published') return;

    // 1. Notify job creator (recruiter)
    if (job.createdBy) {
      const existingRecruiterNotif = await Notification.findOne({
        recipient: job.createdBy,
        type: 'job_published',
        'relatedEntity.entityId': job._id
      });

      if (!existingRecruiterNotif) {
        await createNotification({
          recipient: job.createdBy,
          type: 'job_published',
          title: 'Job Posting Published',
          message: `Your job posting "${job.title}" has been approved and published.`,
          relatedEntity: {
            entityType: 'Job',
            entityId: job._id
          }
        });
      }
    }

    // 2. Evaluate all active student profiles against the job
    const studentProfiles = await StudentProfile.find({
      academicVerificationStatus: { $ne: 'rejected' }
    }).populate('user', 'name email isActive role');

    for (const profile of studentProfiles) {
      if (!profile.user || !profile.user.isActive || profile.user.role !== 'student') {
        continue;
      }

      // Check eligibility using Phase 6 eligibility service
      const evalResult = evaluateEligibility(profile, job);
      if (evalResult && evalResult.eligible) {
        // Prevent duplicate notifications
        const existingStudentNotif = await Notification.findOne({
          recipient: profile.user._id,
          type: 'job_published',
          'relatedEntity.entityId': job._id
        });

        if (!existingStudentNotif) {
          await createNotification({
            recipient: profile.user._id,
            type: 'job_published',
            title: `New Eligible Job: ${job.title}`,
            message: `A new job posting "${job.title}" matching your academic criteria is now open for applications.`,
            relatedEntity: {
              entityType: 'Job',
              entityId: job._id
            }
          });
        }
      }
    }
  } catch (error) {
    console.error('Error in notifyJobPublished:', error.message);
  }
};
