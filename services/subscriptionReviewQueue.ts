import { secureGetJson, secureSetJson } from './secureStorage';

export type ReviewStatus = 'pending' | 'kept' | 'cancelled';

export type SubscriptionReviewItem = {
  subscriptionId: string;
  createdAt: string; // ISO
  status: ReviewStatus;
  notes?: string;
};

const STORAGE_KEY = 'tally_subscription_review_queue_v1';

type QueueState = Record<string, SubscriptionReviewItem>;

async function readState(): Promise<QueueState> {
  return (await secureGetJson<QueueState>(STORAGE_KEY)) ?? {};
}

async function writeState(state: QueueState): Promise<void> {
  await secureSetJson(STORAGE_KEY, state);
}

export async function loadSubscriptionReviewQueue(): Promise<QueueState> {
  return readState();
}

export async function markSubscriptionForReview(subscriptionId: string): Promise<QueueState> {
  const state = await readState();
  if (!state[subscriptionId]) {
    state[subscriptionId] = {
      subscriptionId,
      createdAt: new Date().toISOString(),
      status: 'pending',
    };
    await writeState(state);
  }
  return state;
}

export async function updateSubscriptionReviewStatus(
  subscriptionId: string,
  status: ReviewStatus
): Promise<QueueState> {
  const state = await readState();
  const existing = state[subscriptionId];
  if (!existing) {
    state[subscriptionId] = {
      subscriptionId,
      createdAt: new Date().toISOString(),
      status,
    };
  } else {
    state[subscriptionId] = { ...existing, status };
  }
  await writeState(state);
  return state;
}

export async function removeSubscriptionFromReviewQueue(subscriptionId: string): Promise<QueueState> {
  const state = await readState();
  if (state[subscriptionId]) {
    delete state[subscriptionId];
    await writeState(state);
  }
  return state;
}
