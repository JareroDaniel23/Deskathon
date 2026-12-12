// JobSnapshot de CONTRACTS.md + `agents` (árbol de subagentes) + `artifacts.sheet_url`.
export type StageId = 'research' | 'script' | 'animate' | 'render';
export type Status = 'pending' | 'running' | 'done' | 'error';

export type ToolNode = {id: string; name: string; title: string; status: Status};
export type Extras = {youtube?: string; srt?: string};
export type AgentNode = {
  id: string; // tool_use_id de la llamada Agent
  type: string; // repo | landing | guion | animador | revisor | render
  label: string; // texto para la web
  stage: StageId;
  task: string; // lo que el director le encargó
  status: Status;
  started_ms: number;
  ms: number | null;
  msg: string | null; // lo último que dijo
  tools: ToolNode[]; // sus últimas acciones
  summary: string | null; // su resumen al terminar
  card?: {ok: boolean; text: string}[]; // su tarjeta de verificación (✔/✖ por punto de su plan)
};

export type Snapshot = {
  job_id: string;
  status: 'queued' | 'running' | 'awaiting_approval' | 'succeeded' | 'failed';
  /** plan: investigar + guion (se detiene para que apruebes). produce: animar, revisar, renderizar. */
  phase: 'plan' | 'produce';
  /** formato pedido (auto, dia, codigo, publico) y el que eligió el guionista si era auto */
  format: string;
  format_resolved: string | null;
  stage: StageId;
  progress: number;
  stages: {id: StageId; label: string; status: Status; ms: number | null}[];
  brief?: {repo: string; landing_url: string | null; prompt: string | null; images: number};
  agents: AgentNode[];
  log: {t: number; stage: StageId | 'main'; agent?: string; msg: string}[];
  artifacts: {format_chosen: 'launch_30'; scenes: {id: string; headline: string; vo?: string | null; beat?: string | null; from?: number | null; dur?: number | null}[]; lang: string; repo_lang: string | null; idea: string | null; sheet_url: string | null; capture_url: string | null; palette: {name: string; value: string}[]};
  result: {video_url: string; download_url: string; duration_s: number | null; width: number; height: number; youtube_url?: string | null; srt_url?: string | null} | null;
  error: {code: string; message: string} | null;
  metrics: {elapsed_ms: number; cost_usd: number; tokens_in: number; tokens_out: number};
};

export type Job = {
  id: string;
  dir: string;
  input: {repo: string; landing_url: string | null; prompt: string | null; images: string[]; format: string; lang: string};
  sessionId: string | null;
  videoPath: string | null;
  extras?: Extras;
  snapshot: Snapshot;
  /** Cuánto se ha usado este video: cambios pedidos y gasto acumulado de todas sus fases. */
  usage: {rewrites: number; langs: number; revisions: number; spent: number};
};

export type RunMode =
  | {kind: 'plan'}
  | {kind: 'replan'; feedback: string}
  | {kind: 'produce'}
  | {kind: 'revise'; message: string};
