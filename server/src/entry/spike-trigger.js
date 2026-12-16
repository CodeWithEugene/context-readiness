export async function run(event) {
  console.log('WEBTRIGGER_PING ' + JSON.stringify({ hasEvent: !!event }));
  return { statusCode: 200, body: JSON.stringify({ ok: true, ping: 'pong' }) };
}
