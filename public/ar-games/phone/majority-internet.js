'use strict';

(() => {
  const room = new URLSearchParams(location.search).get('room') || '';
  const identityKey = 'majority:internet:' + room;
  const identity = sessionStorage.getItem(identityKey) || crypto.randomUUID();
  sessionStorage.setItem(identityKey, identity);
  let common;
  let personal = {};
  let pending;
  let connection = 'Подключение к ведущему…';

  const client = new ARConnect.Client({
    role: 'player', clientId: identity, gameId: 'majority.live', room, storage: sessionStorage,
    onState(message) { connection = message; },
    onGameState(message) {
      queueMicrotask(() => window.dispatchEvent(new Event('majority-state')));
      if (message.clientId !== identity) { common = message.state; return; }
      personal = message.state;
      if (!pending) return;
      if (personal.requestId !== pending.id && (personal.requestId || (!personal.error && !(pending.path === '/join' ? personal.registered : personal.vote === pending.letter)))) return;
      clearTimeout(pending.timer);
      const request = pending;
      pending = null;
      if (personal.error) request.reject(new Error(personal.error));
      else request.resolve(request.path === '/join' ? { token: identity } : { vote: personal.vote });
    },
  });
  client.start();
  window.majorityInternet = (path, body) => {
    if (path === '/state') {
      if (!common || !client.ready) return Promise.reject(new Error(connection));
      return Promise.resolve({
        ...common, registered: Boolean(personal.registered),
        vote: personal.roundId === common.roundId ? personal.vote : undefined,
        points: Number(personal.points) || 0,
        eliminated: Boolean(personal.eliminated),
      });
    }
    return new Promise((resolve, reject) => {
      const action = path === '/join' ? 'majority.join' : 'majority.vote';
      const id = crypto.randomUUID();
      if (pending && path === '/vote' && pending.path === path && pending.roundId !== body.roundId) {
        clearTimeout(pending.timer);
        pending.reject(new Error('Раунд сменился.'));
        pending = null;
      }
      if (pending || !client.ready || !client.sendCommand(action, { ...body, requestId: id })) { reject(new Error(connection)); return; }
      pending = { path, id, roundId:body?.roundId, letter: body?.letter, resolve, reject, timer: setTimeout(() => {
        pending = null;
        reject(new Error('Ведущий ещё не подтвердил запрос.'));
      }, 8000) };
    });
  };
})();
