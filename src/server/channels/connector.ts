import type { Channel } from "../agents/types";

export type InboundChannelMessage = {
  channel: Channel;
  externalId: string;
  text: string;
  userId?: string;
  conversationId?: string;
};

export type OutboundDraft = {
  channel: Channel;
  recipientId: string;
  text: string;
  requiresApproval: true;
};

export type ChannelConnector = {
  channel: Channel;
  normalizeInbound(payload: unknown): InboundChannelMessage | null;
  createOutboundDraft(message: InboundChannelMessage, text: string): OutboundDraft;
};

export const slackFutureConnector: Pick<ChannelConnector, "channel"> = {
  channel: "slack"
};
