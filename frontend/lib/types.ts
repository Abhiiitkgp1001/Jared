// all the types that match our backend models

export interface Recruiter {
  id: string
  email: string
}

export interface AuthResponse {
  token: string
  recruiter_id: string
}

export interface Sequence {
  id: string
  name: string
  is_active: boolean
  step_count: number
  candidate_count: number
}

export interface SequenceStep {
  id: string
  step_order: number
  subject: string
  html_body: string
  delay_minutes: number
}

export interface SequenceDetail {
  id: string
  name: string
  is_active: boolean
  steps: SequenceStep[]
}

export interface CandidateReply {
  id: string
  body: string
  sentiment: "interested" | "not_interested" | "referral" | "neutral"
  received_at: string
  nylas_message_id: string
}

export interface Candidate {
  id: string
  email: string
  name: string
  state: "enrolled" | "email_sent" | "replied" | "interested" | "not_interested"
  current_step: number
  replied: boolean
  state_changed_at: string
  referred_by: string | null
  referrer: {
    id: string
    email: string
    name: string
  } | null
  replies: CandidateReply[]
}

export interface SequenceAnalytics {
  sequence: {
    id: string
    name: string
    is_active: boolean
    step_count: number
  }
  analytics: {
    total: number
    sent: number
    replied: number
    interested: number
    not_interested: number
    referrals: number
    reply_rate: number
    interest_rate: number
  }
  candidates: Candidate[]
}

export interface DashboardOverview {
  recruiter: string
  total_sequences: number
  sequences: {
    id: string
    name: string
    is_active: boolean
    total: number
    sent: number
    replied: number
    interested: number
    reply_rate: number
  }[]
}