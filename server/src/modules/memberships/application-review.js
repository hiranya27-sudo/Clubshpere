import ClubMembership from "../../models/ClubMembership.js";
import MembershipApplication from "../../models/MembershipApplication.js";
import Notification from "../../models/Notification.js";
import { emitClubEvent } from "../../sockets/index.js";

export const reviewMembershipApplication = async ({
  applicationId,
  clubId,
  reviewerId,
  status,
  io,
}) => {
  const filter = { _id: applicationId, status: "pending" };
  if (clubId) filter.clubId = clubId;

  const application = await MembershipApplication.findOneAndUpdate(
    filter,
    { $set: { status, reviewedBy: reviewerId, reviewedAt: new Date() } },
    { returnDocument: "after", runValidators: true }
  );

  if (!application) {
    const existingApplication = await MembershipApplication.exists(
      clubId ? { _id: applicationId, clubId } : { _id: applicationId }
    );
    return { error: existingApplication ? "already-reviewed" : "not-found" };
  }

  if (status === "approved") {
    await ClubMembership.findOneAndUpdate(
      { clubId: application.clubId, userId: application.userId },
      { $set: { role: "Member", status: "active" } },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );
  }

  const notification = await Notification.create({
    clubId: application.clubId,
    userId: application.userId,
    title: `Membership application ${status}`,
    message: `Your membership application was ${status}.`,
    type: "membership",
  });

  if (io) {
    emitClubEvent(io, application.clubId, "notification:new", {
      notification,
      userId: notification.userId,
    });
  }

  return { application };
};
