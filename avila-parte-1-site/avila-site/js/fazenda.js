// FAZENDA: escolha global da fazenda (coleção properties) e contas por fazenda.
const Faz={
 COLS:{fields:'Talhões',pastures:'Pastos',livestock_lots:'Lotes de gado',machines:'Máquinas',inventory_items:'Itens do estoque',documents:'Documentos',assets_farm:'Bens do patrimônio',financial_transactions:'Lançamentos'},
 lista(){return [...DB.lista('properties')].sort((a,b)=>String(a.nome).localeCompare(String(b.nome),'pt-BR',{numeric:true}))},
 // id da fazenda escolhida no topo; '' = todas
 atual(){const id=App.filtro.propriedade;return id&&DB.pega('properties',id)?id:''},
 nome(){return Cad.nome('properties',this.atual())||'Todas as fazendas'},
 escolhe(id){App.filtro.propriedade=id;App.guardaFiltro();App.pinta()},
 // registro pertence à fazenda? Sem fazenda escolhida, tudo pertence.
 do(o,id=this.atual()){return!id||this.de(o)===id},
 // fazenda de um registro: a informada nele ou a do talhão, lote, pasto ou máquina ligados
 de(o){return o.propriedade||(o.talhao&&Cad.talhao(o.talhao)?.propriedade)||(o.lote&&Cad.lote(o.lote)?.propriedade)||(o.pasto&&DB.pega('pastures',o.pasto)?.propriedade)||(o.maquina&&Cad.maquina(o.maquina)?.propriedade)||''},
 // fazenda para um lançamento novo: a do vínculo citado; senão, a escolhida no topo
 sugere(t){return this.de(t)||this.atual()},
 seletor(){const l=this.lista();return`<select data-faz aria-label="Fazenda">${UI.ops([['',l.length?'Todas as fazendas':'Fazenda: não cadastrada'],...l.map(p=>[p.id,p.nome]),['+','Adicionar fazenda…']],this.atual())}</select>`},
 liga(e){const s=$('[data-faz]',e);if(s)s.onchange=()=>{if(s.value==='+'){s.value=this.atual();return this.form()}this.escolhe(s.value)}},
 campo(val,novo){return{id:'propriedade',rot:'Fazenda',tipo:'propriedade',val:val??(novo?this.atual():''),vazio:'Não informada'}},
 // área da lavoura: soma dos talhões; se não houver, a informada no cadastro da fazenda
 area(id){const t=soma(DB.lista('fields').filter(f=>!f.arquivado&&(!id||f.propriedade===id)),f=>f.area);return t||soma(this.lista().filter(p=>!id||p.id===id),p=>p.areaLavoura)},
 cabecas(id){return soma(DB.lista('livestock_lots').filter(l=>l.situacao!=='encerrado'&&(!id||this.de(l)===id)),l=>Reb.cabecas(l.id))},
 UF:'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' '),
 form(p){UI.form({titulo:p?'Editar fazenda':'Nova fazenda',sub:'Só o nome é necessário. O resto pode ficar para depois.',campos:[
  {id:'nome',rot:'Nome da fazenda',obrig:1,largo:1,val:p?.nome,ph:'Ex.: Fazenda Boa Vista'},{id:'municipio',rot:'Município',val:p?.municipio},{id:'uf',rot:'Estado',tipo:'select',ops:this.UF.map(u=>[u,u]),val:p?.uf,vazio:'Não informado'},
  {id:'posse',rot:'Tipo de posse',tipo:'select',ops:['Própria','Arrendada','Parceria','Comodato'].map(x=>[x,x]),val:p?.posse,vazio:'Não informado'},{id:'responsavel',rot:'Responsável',val:p?.responsavel},
  {id:'area',rot:'Área total (ha)',tipo:'numero',val:p?.area},{id:'areaLavoura',rot:'Área de lavoura (ha)',tipo:'numero',val:p?.areaLavoura},{id:'areaPasto',rot:'Área de pasto (ha)',tipo:'numero',val:p?.areaPasto},{id:'areaReserva',rot:'Reserva e APP (ha)',tipo:'numero',val:p?.areaReserva},
  {id:'car',rot:'Número do CAR',val:p?.car,largo:1},{id:'matricula',rot:'Matrícula do imóvel',val:p?.matricula},{id:'ccir',rot:'CCIR / INCRA',val:p?.ccir},{id:'obs',rot:'Observações',tipo:'area',val:p?.obs,largo:1}],
  excluir:p&&(async()=>{const us=Object.entries(this.COLS).map(([c,n])=>[DB.lista(c).filter(x=>x.propriedade===p.id).length,n.toLowerCase()]).filter(x=>x[0]);if(us.length){UI.aviso('Não dá para apagar: ainda há '+us.map(u=>u[0]+' '+u[1]).join(', ')+' nesta fazenda.','erro');return false}
   if(!await UI.confirma('Apagar '+p.nome+'?','A fazenda sai do cadastro. Nada está ligado a ela.','Apagar')||!await DB.apaga('properties',p.id))return false;if(App.filtro.propriedade===p.id)App.filtro.propriedade='';App.guardaFiltro();UI.aviso('Fazenda apagada.');App.ir('fazenda')}),
  salvar:async v=>{for(const k of['area','areaLavoura','areaPasto','areaReserva'])if(v[k]!==null&&v[k]<0){UI.aviso('A área não pode ser negativa.','erro');return false}
   if(v.area&&soma(['areaLavoura','areaPasto','areaReserva'],k=>v[k])>v.area){UI.aviso('Lavoura, pasto e reserva somam mais que a área total. Confira.','erro');return false}
   if(this.lista().some(x=>x.id!==p?.id&&slugId(x.nome)===slugId(v.nome))){UI.aviso('Já existe uma fazenda com esse nome.','erro');return false}
   const r=await DB.salva('properties',{...v,id:p?.id});if(!r)return false;UI.aviso('Fazenda salva.');if(!p){App.filtro.propriedade=r.id;App.guardaFiltro();App.ir('fazenda-'+r.id)}}})}
};
