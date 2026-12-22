// Asks grade-worker.mjs for a session's equities and puts each answer on the
// session it was asked for, whatever is on screen when it arrives.
export function grader(makeWorker, done, failed) {
  let worker = null, id = 0;
  const waiting = new Map(); // job id -> session
  return (session) => {
    if ([...waiting.values()].includes(session)) return;
    if (!worker) {
      worker = makeWorker();
      worker.onmessage = ({ data }) => {
        const s = waiting.get(data.id);
        waiting.delete(data.id);
        s.equities = data.equities;
        done(s);
      };
      worker.onerror = () => { worker = null; waiting.clear(); failed(); };
    }
    waiting.set(++id, session);
    worker.postMessage({ id, spots: session.spots.map(({ hole, board, opponents }) => ({ hole, board, opponents })) });
  };
}
