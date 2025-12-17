export interface StreamResponse {
    status: string;
    pipeline_id: string;
    streams: { uri: string; websocket_channel: string; notification: string }[];
}