// Liga o site. Fora do Claude, espera saber se há um servidor próprio e quem está conectado.
Promise.resolve(window.AVILA_PRONTO).finally(()=>{App.liga();const e=window.AVILA?.eu;if(e){const s=document.querySelector('#sair');s.textContent=e.nome+' (sair)';s.hidden=false;s.onclick=x=>{x.preventDefault();AVILA.sai()};if(e.trocar)Equipe.trocaSenha(true)}});
