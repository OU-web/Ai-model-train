/** Event shape streamed from /coding-agent/task/{id}/events (same as the old CodingAgent). */
export interface AgentEvent {
  type:
    | "task_started"
    | "assistant_text"
    | "thinking"
    | "tool_use"
    | "tool_result"
    | "approval_request"
    | "tool_denied"
    | "task_completed"
    | "task_failed"
    | "assistant_delta"
    | "thinking_delta"
    | "ping";
  /** Full block text (assistant_text, thinking). */
  content?: string;
  /** Live chunk text (assistant_delta, thinking_delta). */
  text?: string;
  tool_name?: string;
  command?: string;
  description?: string;
  output?: string;
  error?: string;
  task_id?: string;
  tool_use_id?: string;
  turn?: number;
}

export interface Approval {
  tool_use_id: string;
  tool_name: string;
  command: string;
  description: string;
}

export type RunStatus = "idle" | "running" | "completed" | "failed";
