// Confere a versão do Node e abre o servidor com uma mensagem clara se algo faltar.
const [a,b]=process.versions.node.split('.').map(Number);
if(a<22||(a===22&&b<13)){console.error('\n  Este projeto precisa do Node.js 22.13 ou mais novo. O seu é o '+process.versions.node+'.\n  Baixe a versão LTS em https://nodejs.org e abra de novo.\n');process.exit(1)}
process.on('uncaughtException',e=>{console.error(e.code==='EADDRINUSE'?'\n  O site já está aberto em outra janela, ou a porta está ocupada.\n  Feche a outra janela ou troque PORTA no arquivo .env.\n':e);process.exit(1)});
process.removeAllListeners('warning');process.on('warning',w=>{if(w.name!=='ExperimentalWarning')console.warn(w)});
await import('./servidor.mjs');
