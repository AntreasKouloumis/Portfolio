// Code excerpts shown on a project page, keyed by the project's file name in src/content/projects
export interface Snippet {
  title: string;
  text: string;
  code: string;
}

export const snippets: Record<string, Snippet[]> = {
  'conversational-character': [
    {
      title: 'Speaking before the reply is finished',
      text: 'The reply streams in token by token. Every complete sentence goes to text-to-speech straight away, and a playback queue plays the clips in order while the next ones are still being generated and voiced.',
      code: `void OnDelta(string delta)
{
    buffer.Append(delta);
    while (TryCutSentence(buffer, minSentenceChars, splitFirstChunkOnComma && sentenceCount == 0,
                          maxChunkCharsBeforeComma, out string sentence))
        Enqueue(sentence);
}

void Enqueue(string sentence)
{
    if (string.IsNullOrWhiteSpace(sentence))
        return;

    sentenceCount++;
    pending.Enqueue((sentence, SynthesizeAsync(sentence, ct))); // TTS starts now, in parallel
}

async UniTask PlayQueueAsync()
{
    while (true)
    {
        if (pending.Count == 0)
        {
            if (streamFinished)
                return;

            await UniTask.Yield(PlayerLoopTiming.Update, ct);
            continue;
        }

        (string sentence, UniTask<AudioClip> clipTask) = pending.Dequeue();
        PlayReply(await clipTask);
        await UniTask.WaitWhile(() => audioSource.isPlaying, cancellationToken: ct);
    }
}`,
    },
    {
      title: 'Tool calls inside the stream',
      text: 'A custom download handler reads the server-sent events as the bytes arrive. Text goes straight to the speech queue, while tool calls, which OpenAI sends in fragments, are stitched back together by index and run once the stream ends.',
      code: `private void ProcessLine(string current)
{
    if (!current.StartsWith("data:"))
    {
        rawText.AppendLine(current); // errors come back as plain JSON
        return;
    }

    string payload = current.Substring(5).Trim();
    if (payload == "[DONE]")
        return;

    StreamDelta delta = JsonUtility.FromJson<StreamChunk>(payload)?.choices?[0].delta;
    if (delta == null)
        return;

    if (delta.tool_calls != null)
        foreach (ToolCallDelta part in delta.tool_calls)
            AppendToolCall(part); // id, name and arguments arrive in pieces

    if (!string.IsNullOrEmpty(delta.content))
    {
        fullText.Append(delta.content);
        onDelta?.Invoke(delta.content);
    }
}`,
    },
    {
      title: 'A stall timeout, not a total timeout',
      text: 'A long sentence of speech can take a while to download, so a fixed timeout either cuts it off or waits forever on a dead connection. The request only gives up when no bytes have moved in either direction for a few seconds.',
      code: `request.timeout = 0; // no total limit, the loop below watches for stalls
UnityWebRequestAsyncOperation operation = request.SendWebRequest();

ulong lastBytes = 0;
Stopwatch sinceProgress = Stopwatch.StartNew();

while (!operation.isDone)
{
    await UniTask.Yield(PlayerLoopTiming.Update, ct);

    ulong bytes = request.uploadedBytes + request.downloadedBytes;
    if (bytes != lastBytes)
    {
        lastBytes = bytes;
        sinceProgress.Restart();
    }
    else if (sinceProgress.Elapsed.TotalSeconds > TimeoutSeconds)
    {
        request.Abort();
        return true; // stalled: the caller retries
    }
}`,
    },
  ],
};
