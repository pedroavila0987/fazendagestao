// IA: acesso ao Claude, sempre por clique da pessoa. A classificação básica NÃO usa isto (ver motor.js).
const IA={s:undefined,
 async liga(){if(this.s===undefined)try{this.s=await window.claude?.use?.('sample')||null}catch{this.s=null}return this.s},
 ERRO:{not_granted:'Você não autorizou o uso da IA nesta página. A classificação por palavras-chave continua funcionando.',sampling_disabled:'A IA não está disponível nesta conta.',rate_limited:'Limite de uso da IA atingido. Tente mais tarde.',session_expired:'Entre de novo na sua conta para usar a IA.',image_rejected:'Não consegui abrir esta imagem. Envie JPG ou PNG.',images_unavailable:'O envio de imagens não está disponível aqui.',refused:'A IA não respondeu a este pedido.',invalid_json:'A IA respondeu fora do formato. Tente de novo.',cancelled:''},
 msg(e){return this.ERRO[e?.code]??'A IA não respondeu agora. Tente de novo em instantes.'},
 // texto(prompt ou turnos, opções do sample) -> string. Lança erro com .aviso pronto para mostrar.
 async texto(p,o={}){const s=await this.liga();if(!s)throw{aviso:'A IA não está disponível nesta tela.'};try{return(await s(p,o)).text}catch(e){throw{...e,code:e.code,aviso:this.msg(e)}}},
 async json(p,o={}){const s=await this.liga();if(!s)throw{aviso:'A IA não está disponível nesta tela.'};try{return await s.json(p,o)}catch(e){throw{...e,code:e.code,aviso:this.msg(e)}}},
 async limites(){const s=await this.liga();try{return s?await s.limits():null}catch{return null}}
};
