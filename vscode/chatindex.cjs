'use strict';
const fs = require('node:fs');
const counts = ['sitzungen','nachrichten','pruefen','fehler','katalog','ohne_treffer',
                'konflikte','offene_eltern','modelleingaben'];

function pruefen(s) {
  if (!s || s.schema !== 'halo.chatindex.v1' ||
      Object.keys(s).length !== counts.length + 3 ||
      typeof s.zeit !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(s.zeit) ||
      !Number.isFinite(Date.parse(s.zeit)) ||
      counts.some(k => !Number.isSafeInteger(s[k]) || s[k] < 0) ||
      s.sitzungen > s.nachrichten || s.ohne_treffer > s.katalog ||
      ['pruefen','konflikte','offene_eltern','modelleingaben'].some(k => s[k] > s.nachrichten)) {
    throw Error('Ungültiger Chatindex');
  }
  const status = s.fehler || !s.nachrichten ? 'rot' :
    s.pruefen || s.konflikte || s.offene_eltern || s.katalog || !s.modelleingaben ? 'gelb' : 'gruen';
  if (s.status !== status) throw Error('Unplausible Chatampel');
  return s;
}

function lesen(file) {
  const fd = fs.openSync(file,'r');
  try {
    const stat = fs.fstatSync(fd);
    if (!stat.isFile() || stat.size > 8192) throw Error('Statusdatei erwartet');
    const buf = Buffer.alloc(8193);
    const n = fs.readSync(fd,buf,0,buf.length,0);
    if (n !== stat.size) throw Error('Geänderte Statusdatei');
    return pruefen(JSON.parse(buf.toString('utf8',0,n)));
  } finally {
    fs.closeSync(fd);
  }
}

function beschreibung(s) {
  return 'Chatindex ' + s.status + ' · ' + s.sitzungen + ' Sitzungen · ' + s.nachrichten +
    ' Beiträge · ' + s.pruefen + ' zu prüfen · ' + s.ohne_treffer + '/' + s.katalog +
    ' Titel ohne Treffer · ' + s.fehler + ' Fehler · Stand ' + s.zeit;
}

function anmelden(v, context, command) {
  let bar;
  context.subscriptions.push(v.commands.registerCommand(command, async () => {
    if (!v.workspace.isTrusted || v.env.remoteName) return;
    const files = await v.window.showOpenDialog({canSelectMany:false,filters:{Chatindex:['json']},
                                                openLabel:'Chatindex prüfen'});
    if (!files || !files.length) return;
    try {
      const file = files[0];
      if (file.scheme !== 'file' || file.authority || /^(?:\\\\|\/\/)/.test(file.fsPath)) throw Error();
      const s = lesen(file.fsPath);
      if (!bar) {
        bar = v.window.createStatusBarItem(v.StatusBarAlignment.Left, 3);
        bar.name = 'Chatindex';
        bar.command = command;
        context.subscriptions.push(bar);
      }
      bar.text = ({rot:'$(error)',gelb:'$(warning)',gruen:'$(pass)'})[s.status] +
                 ' Chatindex ' + s.status + ' · ' + s.pruefen;
      bar.tooltip = beschreibung(s);
      bar.show();
      return v.window.showInformationMessage(bar.tooltip);
    } catch {
      if (bar) bar.hide();
      return v.window.showErrorMessage('Keine gültige lokale Chatindex-Statusdatei.');
    }
  }));
}
module.exports = {lesen, pruefen, beschreibung, anmelden};
