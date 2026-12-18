const $=id=>document.getElementById(id)
const ler=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}}
const gravar=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
let cfg=ler('tc_cfg',{eu:'',feito:{}})
cfg.empresas||=[{id:'treino',nome:'Treino'},{id:'real',nome:'Empresa 1'}]
cfg.emp||=cfg.modo||'treino'
if(!cfg.empresas.some(e=>e.id===cfg.emp))cfg.emp='treino'
cfg.modo=cfg.emp==='treino'?'treino':'real'
const vazio=()=>({ops:[],orc:{},doc:1,tarefas:[],docs:[],contactos:[],ocorr:[],hist:[]})
const antigas=()=>ler('contas',[]).map(o=>{const base={data:hoje(),op:{meter:'capital',pagar:'despesa'}[o.op]||o.op};return['comprar','vender','servico'].includes(o.op)?{...base,qtd:o.q,preco:o.v,pago:o.r??''}:{...base,valor:o.v}})
const carregar=()=>{const d=ler('tc_'+cfg.emp,null);return d?{...vazio(),...d}:cfg.emp==='treino'?{...vazio(),ops:antigas()}:vazio()}
let db=carregar()
const salvar=()=>{gravar('tc_'+cfg.emp,db);gravar('tc_cfg',cfg)}
const F={tipo:['O quê?',[['45','Dinheiro em caixa'],['43','Dinheiro no banco'],['cliente','Cliente que já deve'],['fornecedor','Dívida a fornecedor'],['stock','Stock existente'],['equip','Equipamento existente'],['33','Empréstimo em curso']]],data:['Data','date'],quem:['Cliente / fornecedor / pessoa','text'],item:['Produto, serviço ou bem','text'],qtd:['Quantidade','number'],preco:['Preço de cada, sem IVA','number'],valor:['Valor (Kz)','number'],juros:['Juros (Kz)','number'],iva:['IVA %','number'],ret:['Cliente retém 6,5%?','check'],pago:['Pago/recebido agora (vazio = tudo)','number'],venc:['Vencimento','date'],meio:['Meio',[['45','Caixa'],['43','Banco']]],fixo:['Comportamento',[['fixo','Fixo'],['variavel','Variável']]],direto:['Ligação',[['indireto','Indirecto'],['direto','Directo']]],anos:['Vida útil (anos)','number'],alim:['Subsídio de alimentação','number'],transp:['Subsídio de transporte','number'],imposto:['Imposto',[['342','IRT'],['343','INSS'],['341','Imposto Industrial']]],doc:['Nº do documento','text'],aprov:['Quem autorizou','text']}
const OPS={
inicial:['Saldo inicial (o que já existe)','tipo quem item qtd valor venc doc','É o ponto de partida. Não é receita nem gasto. Em stock, o valor é o custo total das unidades.'],
capital:['Dono mete dinheiro','valor meio','Entrou dinheiro do dono. Não é receita.'],
vender:['Vender produto','quem item qtd preco iva pago venc meio doc','A receita conta já, mesmo por receber. O stock sai pelo custo médio.'],
servico:['Prestar serviço','quem item qtd preco iva ret pago venc meio doc','Serviço não usa stock. A receita conta quando é prestado.'],
receber:['Receber de cliente','quem valor meio doc','Entra dinheiro que já era teu. O lucro não muda.'],
comprar:['Comprar stock','quem item qtd preco iva pago venc meio doc aprov','Trocaste dinheiro ou dívida por mercadoria. Ainda não é custo.'],
pagarforn:['Pagar fornecedor','quem valor meio doc aprov','Baixa a dívida. O custo já foi registado antes.'],
despesa:['Despesa','quem item valor iva fixo direto pago venc meio doc aprov','Gasto do período: reduz o lucro.'],
salario:['Processar salário','quem valor alim transp doc aprov','Regista o custo, o líquido a pagar e o que se deve ao Estado. Ainda não saiu dinheiro.'],
pagarsal:['Pagar salário','quem valor meio doc aprov','Sai o líquido. O custo já foi registado no processamento.'],
pagarimp:['Pagar IRT, INSS ou Imposto Industrial','imposto valor meio doc aprov','Entregas ao Estado o que devias.'],
pagariva:['Apurar e pagar IVA','meio doc aprov','Cobrado menos dedutível. Paga-se a diferença.'],
equip:['Comprar equipamento','quem item valor iva anos pago venc meio doc aprov','É investimento, não despesa. O custo entra aos poucos pela amortização.'],
amortizar:['Amortizar (desgaste)','valor doc','É custo, mas não sai dinheiro.'],
emprestimo:['Receber empréstimo','quem valor venc meio doc','Dinheiro emprestado não é receita: é dívida.'],
amortemp:['Pagar empréstimo','valor juros meio doc aprov','O capital baixa a dívida; só os juros são custo.'],
impind:['Registar Imposto Industrial estimado','valor doc','Custo e dívida ao Estado, ainda sem sair dinheiro.'],
transferir:['Transferir caixa ↔ banco','meio valor doc','O dinheiro muda de sítio. No campo Meio escolhe a origem.'],
levantar:['Dono retira dinheiro','valor meio doc aprov','Não é despesa: reduz o capital próprio.']}
let opSel='servico',msg=''
const card=(t,h)=>`<section>${t?`<h2>${t}</h2>`:''}${h}</section>`
const linhas=a=>a.map(([n,v,t])=>`<div class="r${t?' t':''}"><span>${n}</span><span>${typeof v==='number'?kz(v):v}</span></div>`).join('')
const tabela=(cab,l)=>`<div class="sc"><table><tr>${cab.map(c=>`<th>${c}</th>`).join('')}</tr>${l.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`
const campo=(id,rot,tipo,v='')=>Array.isArray(tipo)?`<label>${rot}<select id="${id}">${tipo.map(([k,n])=>`<option value="${k}"${k===v?' selected':''}>${n}</option>`).join('')}</select></label>`:tipo==='check'?`<label class="ck"><input type="checkbox" id="${id}"> ${rot}</label>`:tipo==='area'?`<label class="w">${rot}<textarea id="${id}" rows="4">${esc(v)}</textarea></label>`:`<label>${rot}<input id="${id}" type="${tipo}" value="${esc(v)}"${id==='f_quem'?' list="dl_quem"':''}${tipo==='number'?' inputmode="decimal" min="0" step="any"':''}></label>`
const bt=(a,t,x='',c='')=>`<button data-a="${a}" data-x="${x}" class="${c}">${t}</button>`
const val=id=>$(id)?$(id).value.trim():''
const nv=id=>num(val(id))
const registo=(permitidas)=>{
if(!permitidas.includes(opSel))opSel=permitidas[0]
const[nome,campos]=OPS[opSel]
const def={data:hoje(),qtd:1,iva:0,anos:4}
return card('Registar operação',`<label class="w">O que aconteceu?<select id="opsel">${permitidas.map(k=>`<option value="${k}"${k===opSel?' selected':''}>${OPS[k][0]}</option>`).join('')}</select></label><div class="g">${['data',...campos.split(' ')].map(c=>campo('f_'+c,c==='valor'&&opSel==='salario'?'Salário base bruto':F[c][0],F[c][1],def[c]??'')).join('')}</div>${opSel==='amortizar'?`<p>Sugestão mensal pelos bens registados: <b>${kz(livro(db.ops).bens.reduce((a,x)=>a+x.v/x.anos/12,0))}</b></p>`:''}<label class="w">Adivinha: com quanto ficam caixa + banco? (opcional)<input id="palpite" type="number" inputmode="numeric"></label><div class="g">${bt('registar','Confirmar','','p')}${bt('desfazer','Desfazer última')}</div><p class="m">${msg}</p>${dlQuem()}`)}
function registar(){
const o={op:opSel,data:val('f_data')||hoje(),por:cfg.eu}
for(const c of OPS[opSel][1].split(' '))o[c]=c==='ret'?$('f_ret').checked:val('f_'+c)
if(['qtd','preco'].some(c=>c in o&&!(num(o[c])>0))||('valor'in o&&!(num(o.valor)>0)))return msg='Preenche os valores com números maiores que zero.'
if(['valor','preco','qtd','juros','iva','pago','alim','transp','anos'].some(c=>num(o[c])<0))return msg='Não uses números negativos.'
const tot=(o.preco!=null?num(o.qtd)*num(o.preco):num(o.valor))*(1+num(o.iva)/100)
if(o.pago!==''&&o.pago!=null&&num(o.pago)>tot*(o.ret?1-.065/(1+num(o.iva)/100):1)+.5)return msg='O pago agora é maior do que o total.'
if(['receber','pagarforn'].includes(o.op)){const l=livro(db.ops)[o.op==='receber'?'receber':'pagar'].filter(x=>x.falta>.5),n=l.filter(x=>x.nome===(o.quem||'Sem nome')).reduce((a,x)=>a+x.falta,0);if(num(o.valor)>n+.5)return msg=`"${esc(o.quem||'Sem nome')}" só tem ${kz(n)} em aberto. Nomes: ${[...new Set(l.map(x=>esc(x.nome)))].join(', ')||'nenhum'}.`}
const antes=livro(db.ops),s=livro([...db.ops,o]),novo=s.erros.find(e=>!antes.erros.includes(e))
if(novo)return msg=novo+'. Não foi registado.'
const L=s.diario.at(-1).L
if(!L.length)return msg='Não há nada para registar (valor zero).'
const g=val('palpite')
db.ops.push(o);salvar()
msg=(g===''?'':Math.abs(num(g)-s.dinheiro)<1?'<b>Certo.</b><br>':`<b>Não.</b> Fica ${kz(s.dinheiro)}.<br>`)+`${OPS[o.op][2]}<br>${L.map(([c,d,h])=>`${d?'Débito':'Crédito'} ${c} ${PC[c][0]}: ${kz(d||h)}`).join('<br>')}<br>Lucro: ${kz(antes.lucro)} → <b>${kz(s.lucro)}</b> · Dinheiro: ${kz(antes.dinheiro)} → <b>${kz(s.dinheiro)}</b>`}
const diario=s=>card('Diário (últimos 15)',s.diario.length?s.diario.slice(-15).reverse().map(({o,L})=>`<details><summary>${esc(o.data)} · ${OPS[o.op]?.[0]||esc(o.op)} ${esc(o.quem||'')}</summary>${L.map(([c,d,h])=>`<div class="r"><span>${d?'D':'C'} ${c} ${PC[c][0]}</span><span>${kz(d||h)}</span></div>`).join('')}</details>`).join(''):'<p>Ainda não há registos.</p>')
const balanco=s=>{const g=t=>Object.keys(PC).filter(c=>PC[c][1]===t&&Math.abs(s.b(c))>.5).map(c=>[PC[c][0],t==='A'?s.b(c):-s.b(c)])
return card('Balanço',linhas([...g('A'),['Total do activo',s.ativo,1],...g('P'),['Total do passivo',s.passivo,1],...g('C'),['Resultado do período',s.lucro],['Capital próprio',s.proprio,1],['Passivo + capital próprio',s.passivo+s.proprio,1]])+`<p>${Math.abs(s.ativo-s.passivo-s.proprio)<1?'✓ O balanço fecha.':'✗ Não fecha.'}</p>`)}
const resultados=s=>card('Demonstração de resultados',linhas([['Vendas',s.vendas],['Serviços',s.servicos],['(−) Custo do vendido',-s.cmv],['(−) Pessoal',-s.pessoal],['(−) Outros operacionais',-s.outros],['EBITDA',s.ebitda,1],['(−) Amortizações',-s.amort],['(−) Juros',-s.juros],['(−) Imposto sobre o lucro',-s.imposto],[s.lucro<0?'Prejuízo':'Lucro',s.lucro,1]]))
const fluxos=s=>card('Fluxos de caixa',linhas([['Saldo de abertura',s.fluxo.ini],['Operação',s.fluxo.op],['Investimento',s.fluxo.inv],['Financiamento',s.fluxo.fin],['Caixa + banco no fim',s.dinheiro,1]]))
const abertos=(l,t,cobrar)=>{const a=l.filter(x=>x.falta>.5).sort((x,y)=>x.venc.localeCompare(y.venc))
return card(`${t}: ${kz(a.reduce((n,x)=>n+x.falta,0))}`,a.length?a.map(x=>{const d=Math.round((Date.parse(hoje())-Date.parse(x.venc))/864e5)
return`<div class="r"><span>${esc(x.nome)}<br><small class="${d>0?'x':''}">${d>0?`vencido há ${d} dias`:`vence ${esc(x.venc)}`}</small></span><span>${kz(x.falta)}</span></div>${cobrar?bt('copiar','Copiar mensagem de cobrança',`Bom dia, ${x.nome}. ${d>0?'Venceu':'Vence'} em ${x.venc} o valor de ${kz(x.falta)}${x.doc?` (doc. ${x.doc})`:''}. Pode confirmar o pagamento e enviar o comprovativo? Obrigado.`.replace(/"/g,"'").replace(/</g,''),'s'):''}`}).join(''):'<p>Nada em aberto.</p>')}
const semanas=s=>{let sal=s.dinheiro;const h=hoje()
const div=-s.b('36')-s.b('343')-s.b('342')
const l=[0,1,2,3,4,5,6,7].map(i=>{const de=i?soma(h,i*7):'0000',ate=soma(h,i*7+6),f=x=>x.filter(y=>y.venc>=de&&y.venc<=ate).reduce((a,y)=>a+y.falta,0),e=f(s.receber),sa=f(s.pagar)+(i===0?div:0);sal+=e-sa;return[`Semana ${i+1}`,kz(e),kz(sa),`<b class="${sal<0?'x':''}">${kz(sal)}</b>`]})
return card('Previsão de 8 semanas',tabela(['','Entra','Sai','Saldo'],l)+'<p>Assume que os clientes pagam no prazo. Salários, INSS e IRT em dívida contam já na semana 1. Saldo a vermelho é aviso: age antes.</p>')}
const periodos=s=>{const g=k=>{const m={};for(const d of s.diario){if(['transferir','inicial'].includes(d.o.op))continue;const p=k(d.o.data);m[p]??=[0,0];m[p][d.mov>0?0:1]+=Math.abs(d.mov)}return Object.entries(m).sort().slice(-6).map(([p,[e,sa]])=>[esc(p),kz(e),kz(sa),kz(e-sa)])}
const sem=d=>'sem. '+soma(d,-((new Date(d).getUTCDay()+6)%7))
return card('Fluxo diário, semanal e mensal',[['Dia',d=>d],['Semana',sem],['Mês',d=>d.slice(0,7)]].map(([n,k])=>`<details><summary>Por ${n.toLowerCase()}</summary>${tabela([n,'Entra','Sai','Saldo'],g(k))}</details>`).join(''))}
function conciliar(){
const banco=val('ext').split('\n').map(l=>l.split(';')).filter(x=>x.length>1).map(([d,v,t])=>({d:d.trim(),v:num(v.replace(/[^\d,.-]/g,'').replace(/\.(?=\d{3})/g,'').replace(',','.')),t:t||''}))
const meus=livro(db.ops).diario.filter(x=>x.o.op!=='inicial').map(x=>({d:x.o.data,v:x.L.filter(l=>l[0]==='43').reduce((a,l)=>a+l[1]-l[2],0),t:OPS[x.o.op][0]})).filter(x=>x.v)
const so=[];for(const b of banco){const i=meus.findIndex(m=>Math.abs(m.v-b.v)<1&&Math.abs(Date.parse(m.d)-Date.parse(b.d))<=3*864e5);i<0?so.push(b):meus.splice(i,1)}
const l=a=>a.length?a.map(x=>`<div class="r"><span>${esc(x.d)} ${esc(x.t)}</span><span>${kz(x.v)}</span></div>`).join(''):'<p>Nenhum.</p>'
$('rec').innerHTML=`<h3>No banco, falta no sistema (regista)</h3>${l(so)}<h3>No sistema, falta no banco (confirma ou corrige)</h3>${l(meus)}<p>${so.length||meus.length?'Ainda há diferenças para explicar.':'✓ Reconciliado.'}</p>`}
const DOCS=['Factura','Factura-recibo','Recibo','Proforma','Nota de crédito','Nota de débito','Ordem de pagamento','Nota de encomenda']
function gerar(){
const l=val('d_linhas').split('\n').map(x=>x.split(';')).filter(x=>x.length>2).map(([d,q,p])=>[d,num(q),num(p)]),base=l.reduce((a,x)=>a+x[1]*x[2],0),iva=base*nv('d_iva')/100
if(!base)return $('saida').value='Escreve pelo menos uma linha: descrição;quantidade;preço'
$('saida').value=`RASCUNHO DE ESTUDO · SEM VALIDADE FISCAL\n${val('d_tipo').toUpperCase()} Nº R-${db.doc++}/${hoje().slice(0,4)}\nData: ${hoje()}\nDe: ${val('d_de')}\nPara: ${val('d_para')} · NIF: ${val('d_nif')||'—'}\n\n${l.map(([d,q,p])=>`${d} · ${q} × ${kz(p)} = ${kz(q*p)}`).join('\n')}\n\nSubtotal: ${kz(base)}\nIVA ${nv('d_iva')}%: ${kz(iva)}\nTOTAL: ${kz(base+iva)}`;salvar()}
const orcCampos=[['rec','Receitas'],['pes','Pessoal'],['out','Outros gastos'],['inv','Investimentos']]
function orcamento(s){
const m=cfg.mes||hoje().slice(0,7),p=db.orc[m]||{},r={rec:0,pes:0,out:0,inv:0}
for(const d of s.diario){if(d.o.op==='inicial'||!d.o.data.startsWith(m))continue;for(const[c,D,C]of d.L){if(c==='61'||c==='62')r.rec+=C-D;if(c==='72')r.pes+=D-C;if(['71','75','76'].includes(c))r.out+=D-C;if(c==='11')r.inv+=D-C}}
return card('Orçamento do mês',`<div class="g">${campo('o_mes','Mês','month',m)}${orcCampos.map(([k,n])=>campo('o_'+k,'Previsto: '+n,'number',p[k]??'')).join('')}</div>${bt('orc','Guardar e comparar','','p')}`+tabela(['','Previsto','Real','Desvio'],orcCampos.map(([k,n])=>{const d=r[k]-num(p[k]),bom=k==='rec'?d>=0:d<=0;return[n,kz(num(p[k])),kz(r[k]),`<span class="${bom?'ok':'x'}">${kz(d)}${num(p[k])?` (${(d/num(p[k])*100).toFixed(0)}%)`:''}</span>`]})))}
const custos=s=>{const d=db.ops.filter(o=>o.op==='despesa'),g=(k,v)=>d.filter(o=>o[k]===v).reduce((a,o)=>a+num(o.valor),0),cat={}
for(const o of d){const k=o.item||'Sem categoria';cat[k]=(cat[k]||0)+num(o.valor)}
return card('Onde se gasta',linhas([['Fixos',g('fixo','fixo')],['Variáveis',g('fixo','variavel')],['Directos',g('direto','direto')],['Indirectos',g('direto','indireto')],...Object.entries(cat).sort((a,b)=>b[1]-a[1]).map(([k,v])=>[esc(k),v])]))+card('Rentabilidade por produto ou serviço',tabela(['Item','Receita','Custo directo','Margem'],Object.entries(s.itens).map(([k,x])=>[esc(k),kz(x.venda),kz(x.custo),x.venda?((x.venda-x.custo)/x.venda*100).toFixed(0)+'%':'—'])))+card('Ponto de equilíbrio',`<div class="g">${campo('pe_f','Custos fixos do mês','number',g('fixo','fixo')+s.pessoal||'')}${campo('pe_p','Preço por unidade','number')}${campo('pe_v','Custo variável por unidade','number')}</div>${bt('pe','Calcular','','p')}<p class="m" id="pe_r"></p>`)}
const prazo=(dia)=>{const h=hoje(),[a,m,d]=h.split('-').map(Number),f=(x)=>new Date(Date.UTC(a,m-1+x,dia||0)).toISOString().slice(0,10);if(!dia)return new Date(Date.UTC(a,m,0)).toISOString().slice(0,10);return d<=dia?f(0):f(1)}
const fiscal=s=>card('O que o sistema diz que deves ao Estado',linhas([['IVA cobrado',-s.b('344')],['IVA a deduzir',s.b('345')],['IVA a pagar (ou crédito)',-s.b('344')-s.b('345'),1],['IRT retido',-s.b('342')],['INSS',-s.b('343')],['Imposto Industrial registado',-s.b('341')],['Retenções sofridas (a abater)',s.b('347')]])+`<p>Próximos prazos: INSS <b>${prazo(10)}</b> · IRT <b>${prazo()}</b>. O prazo do IVA depende do regime e a AGT já o prorrogou: confirma no calendário da AGT.</p><p>Estimativa de Imposto Industrial a 25% sobre o resultado antes de imposto: <b>${kz(Math.max(0,s.lucro+s.imposto)*.25)}</b>. É aproximação: o lucro fiscal tem acréscimos e deduções.</p>`)+card('Calculadora de IVA e retenção',`<div class="g">${campo('c_v','Valor','number')}${campo('c_t','Taxa IVA %','number',14)}</div>${bt('iva','Calcular','','p')}<p class="m" id="c_r"></p>`)
const folha=()=>card('Calculadora de salário (2026)',`<div class="g">${campo('s_b','Salário base','number')}${campo('s_a','Alimentação','number')}${campo('s_t','Transporte','number')}</div>${bt('sal','Calcular passo a passo','','p')}<p class="m" id="s_r"></p>`)
function alertas(s){
const a=[],o=db.ops,vistos={}
o.forEach(x=>{const k=[x.op,x.quem,x.valor,x.preco,x.qtd,x.data].join('|');if(vistos[k])a.push(`Possível duplicado: ${OPS[x.op][0]} ${x.quem||''} em ${x.data}`);vistos[k]=1
if(OPS[x.op][1].includes('doc')&&!x.doc)a.push(`Sem documento: ${OPS[x.op][0]} de ${x.data}`)
if(OPS[x.op][1].includes('aprov')&&!x.aprov)a.push(`Sem autorização: ${OPS[x.op][0]} de ${x.data}`)
if(x.aprov&&x.por&&x.aprov.toLowerCase()===x.por.toLowerCase())a.push(`Mesma pessoa registou e autorizou: ${OPS[x.op][0]} de ${x.data}`)
if(x.data>hoje())a.push(`Data no futuro: ${OPS[x.op][0]} ${x.data}`)})
for(const x of s.receber)if(x.falta>.5&&x.venc<hoje())a.push(`Cliente vencido: ${x.nome} ${kz(x.falta)}`)
for(const x of s.pagar)if(x.falta>.5&&x.venc<hoje())a.push(`Fornecedor vencido: ${x.nome} ${kz(x.falta)}`)
a.push(...s.erros)
return a}
function verificar(s){const a=alertas(s)
return card(`Verificação automática: ${a.length} alerta(s)`,a.length?a.map(x=>`<p class="x">• ${esc(x)}</p>`).join(''):'<p class="ok">✓ Sem alertas. Isto não prova que está tudo certo: confere documentos à mão.</p>')+card('Contagem de caixa',`${campo('cont','Dinheiro contado','number')}${bt('contar','Comparar','','p')}<p class="m" id="cont_r"></p>`)+card('Inventário de activos e stock',tabela(['Bem','Valor','Anos','Desde'],s.bens.map(x=>[esc(x.nome),kz(x.v),x.anos,esc(x.data)]))+tabela(['Stock','Unid.','Custo'],Object.entries(s.stock).map(([k,x])=>[esc(k),x.q,kz(x.v)])))}
const indic=s=>indicadores(s).map(([n,v,f,f2,e,acao])=>card(`${n}: <span class="${e>0?'ok':e<0?'x':''}">${v}</span>`,`<p><small>${f}</small></p><p><b>O que diz:</b> ${f2}</p><p>${e>0?'✓ Sinal favorável.':e<0?'⚠ Atenção. '+acao:'Sem dados suficientes para julgar.'}</p>`)).join('')
const relatorio=s=>{const v=s.receber.filter(x=>x.falta>.5&&x.venc<hoje()).reduce((a,x)=>a+x.falta,0),i=indicadores(s).filter(x=>x[4]<0)
return`RELATÓRIO FINANCEIRO · ${hoje()}${cfg.modo==='treino'?' · DADOS DE TREINO':''}\n\n1. Resultado: receitas de ${kz(s.receita)} e ${s.lucro<0?'prejuízo':'lucro'} de ${kz(Math.abs(s.lucro))}.\n2. Dinheiro: ${kz(s.dinheiro)} em caixa e banco. A operação ${s.fluxo.op<0?'consumiu':'gerou'} ${kz(Math.abs(s.fluxo.op))}.\n3. Clientes devem ${kz(s.b('31'))} (vencido: ${kz(v)}). Fornecedores: ${kz(-s.b('32'))}.\n4. Situação: activo ${kz(s.ativo)}, passivo ${kz(s.passivo)}, capital próprio ${kz(s.proprio)}.\n5. Pontos de atenção:\n${i.length?i.map(x=>`- ${x[0]}: ${x[3]} ${x[5]}`).join('\n'):'- Nenhum sinal automático.'}`}
const csv=s=>['Data;Operação;Entidade;Conta;Nome;Débito;Crédito;Documento',...s.diario.flatMap(({o,L})=>L.map(([c,d,h])=>[o.data,OPS[o.op][0],o.quem||'',c,PC[c][0],Math.round(d),Math.round(h),o.doc||''].map(x=>String(x).replace(/[;\n\t]/g,' ').replace(/^(?=[=+@-])/,"'")).join('\t')))].join('\n').replace(/^.*/,h=>h.replace(/;/g,'\t'))
const ferramentas=s=>card('Levar para o Excel, Word e PowerPoint',`${bt('csv','Copiar diário para Excel','','p')}${bt('rel','Copiar relatório para Word')}<textarea id="saida" rows="10" readonly></textarea><p>PowerPoint: 1 slide por ponto do relatório.</p>`)
const MOD_OPS=[['capital','vender','servico','receber','comprar','despesa'],Object.keys(OPS),['capital','transferir','despesa','receber','pagarforn','levantar','emprestimo','amortemp'],['vender','servico','receber','comprar','despesa','pagarforn','capital'],['vender','servico','receber'],['despesa','comprar','vender','servico','capital','equip'],['despesa','servico','vender','equip','salario','capital'],Object.keys(OPS),['pagariva','pagarimp','impind','servico','vender','comprar','despesa'],['salario','pagarsal','pagarimp','capital'],['despesa','pagarforn','levantar','equip','amortizar','capital'],Object.keys(OPS)]
const ferramenta=(i,s)=>[
()=>registo(MOD_OPS[0])+diario(s)+card('Balancete (soma por conta)',tabela(['Conta','Devedor','Credor'],Object.keys(PC).filter(c=>Math.abs(s.b(c))>.5).map(c=>[c+' '+PC[c][0],s.b(c)>0?kz(s.b(c)):'',s.b(c)<0?kz(-s.b(c)):''])))+card('Plano de contas',linhas(Object.entries(PC).map(([c,[n,t]])=>[c+' '+n,{A:'Activo',P:'Passivo',C:'Capital',R:'Receita',G:'Gasto'}[t]]))+'<p>Simplificado, com base no PGC. Confirma os códigos usados na tua empresa.</p>'),
()=>balanco(s)+resultados(s)+fluxos(s)+card('Alterações no capital próprio',linhas([['Saldo de abertura',-s.b('81')],['Entradas do dono',s.capital],['(+) Resultado',s.lucro],['(−) Levantamentos',-s.lev],['Capital próprio no fim',s.proprio,1]]))+card('Anexo (notas automáticas)',`<p>Regime de acréscimo; stock a custo médio; valores em Kz. Clientes em aberto: ${kz(s.b('31'))}. Fornecedores: ${kz(-s.b('32'))}. Empréstimos: ${kz(-s.b('33'))}. Equipamento: ${kz(s.b('11'))}, amortizado ${kz(-s.b('18'))}.</p>`)+registo(MOD_OPS[1]),
()=>card('Hoje',linhas([['Saldo inicial do dia',s.dinheiro-s.diario.filter(d=>d.o.data===hoje()).reduce((a,d)=>a+d.mov,0)],['Caixa',s.b('45')],['Banco (disponível)',s.b('43')],['Saldo final',s.dinheiro,1]])+'<p>Fundo de caixa: define um valor fixo, transfere do banco e repõe com os recibos.</p>')+registo(MOD_OPS[2])+periodos(s)+semanas(s)+card('Reconciliação bancária',`${campo('ext','Cola o extracto, uma linha por movimento: AAAA-MM-DD;valor;descrição (saídas com −)','area')}${bt('conc','Reconciliar','','p')}<div id="rec"></div>`),
()=>abertos(s.receber,'A receber',1)+abertos(s.pagar,'A pagar',0)+registo(MOD_OPS[3]),
()=>card('Criar documento (para praticar)',`<div class="g">${campo('d_tipo','Tipo',DOCS.map(d=>[d,d]))}${campo('d_iva','IVA %','number',14)}${campo('d_de','Emitente','text')}${campo('d_para','Destinatário','text')}${campo('d_nif','NIF','text')}${campo('d_linhas','Linhas: descrição;quantidade;preço','area')}</div>${bt('gerar','Gerar','','p')}<textarea id="saida" rows="11" readonly></textarea>${bt('copsaida','Copiar')}<p>Documento oficial só sai de software validado pela AGT.</p>`)+card('Conferir um documento',`<div class="g">${campo('k_q','Quantidade','number')}${campo('k_p','Preço','number')}${campo('k_i','IVA %','number',14)}${campo('k_t','Total escrito no documento','number')}</div>${bt('conf','Conferir','','p')}<p class="m" id="k_r"></p>`)+registo(MOD_OPS[4]),
()=>registo(MOD_OPS[5])+custos(s),
()=>orcamento(s)+registo(MOD_OPS[6]),
()=>indic(s)+card('Explica tu',`<p>Escolhe um indicador acima e diz em voz alta: o número, o que significa, se é bom e o que fazias. Se não sair sem ler, repete.</p>`),
()=>fiscal(s)+registo(MOD_OPS[8]),
()=>folha()+registo(MOD_OPS[9]),
()=>verificar(s)+registo(MOD_OPS[10]),
()=>ferramentas(s)][i]()
const MISSOES=[
['O dono abre a empresa com 2.000.000 no banco.',o=>o.op==='capital'&&num(o.valor)===2e6&&o.meio==='43'],
['Compraste 20 uniformes a 8.000 à "Fornece", sem IVA, pagando só 60.000 pelo banco. Documento FT10, autorizado por "Ana".',o=>o.op==='comprar'&&num(o.qtd)===20&&num(o.preco)===8000&&num(o.pago)===6e4&&o.doc&&o.aprov],
['Vendeste 12 desses uniformes a 15.000 ao "Clube", que paga depois. (Usa o mesmo nome do artigo e põe 0 no recebido.)',o=>o.op==='vender'&&num(o.qtd)===12&&num(o.preco)===15000&&o.pago==='0'],
['O "Clube" pagou 100.000 pelo banco.',o=>o.op==='receber'&&num(o.valor)===1e5],
['Pagaste 90.000 de renda pelo banco (despesa fixa, indirecta), com documento e autorização.',o=>o.op==='despesa'&&num(o.valor)===9e4&&o.fixo==='fixo'&&o.doc&&o.aprov],
['Processa o salário de 250.000 da "Rita", com 30.000 de alimentação.',o=>o.op==='salario'&&num(o.valor)===25e4&&num(o.alim)===3e4],
['Paga à "Rita" o líquido (usa a calculadora do módulo 10 para saber quanto).',o=>o.op==='pagarsal'&&Math.abs(num(o.valor)-salario(25e4,3e4).liq)<1],
['Compra um computador de 400.000 pelo banco, vida útil 4 anos.',o=>o.op==='equip'&&num(o.valor)===4e5&&num(o.anos)===4],
['Regista a amortização de um mês desse computador.',o=>o.op==='amortizar'&&Math.abs(num(o.valor)-4e5/48)<1]]
function drill(){
const r=(a,b,p)=>(a+Math.floor(Math.random()*(b-a+1)))*p,t=r(0,4,1)
const v=r(5,20,1e5),rec=r(1,4,1e5),d=r(1,4,1e5),sal=r(8,30,1e4),pr=r(10,30,1e3),c=r(5,9,1e3),fx=(pr-c)*r(5,30,1)
return[[`Vendeste ${kz(v)}, recebeste ${kz(rec)}, pagaste ${kz(d)} de despesas. Qual é o LUCRO?`,v-d],[`Vendeste ${kz(v)}, recebeste ${kz(rec)}, pagaste ${kz(d)} de despesas. Quanto variou a CAIXA?`,rec-d],[`Venda de ${kz(v)} sem IVA. Quanto é o IVA a 14%?`,v*.14],[`Salário de ${kz(sal)} sem subsídios. Quanto é o INSS do trabalhador?`,sal*.03],[`Fixos ${kz(fx)}, preço ${kz(pr)}, variável ${kz(c)}. Quantas unidades para não perder?`,fx/(pr-c)]][t]}
let desafio=drill(),ordem={}
const quiz=i=>AULAS[i].quiz.map((x,j)=>{const k=i+'_'+j,o=ordem[k]||(ordem[k]=[0,1,2].sort(()=>Math.random()-.5)),r=cfg.feito[k]
return card(`${j+1}. ${x.p}`,o.map(n=>bt('quiz',x.o[n],`${k}_${n}`,r!=null&&(n===0?'ok':n===r?'x':''))).join('')+(r!=null?`<p>${r===0?'✓':'✗'} ${x.porque}</p>`:''))}).join('')+bt('limpaquiz','Repetir este teste',i)
const nota=i=>AULAS[i].quiz.filter((_,j)=>cfg.feito[i+'_'+j]===0).length
const CV=['Conhecimento dos fundamentos contabilísticos (activo, passivo, resultados, partidas dobradas)','Leitura de balanço, demonstração de resultados e fluxo de caixa','Controlo de caixa, previsão de tesouraria e reconciliação bancária','Controlo de contas a pagar e a receber','Emissão e conferência de documentos comerciais','Classificação de custos, margem e ponto de equilíbrio','Orçamento e análise de desvios','Cálculo e interpretação de indicadores financeiros','Noções de IVA, IRT, INSS e Imposto Industrial','Noções de processamento salarial','Noções de controlo interno','Excel: SOMASE, PROCX, SE e tabelas dinâmicas']
const VISTAS={
trabalho:()=>{const s=livro(db.ops),real=cfg.modo==='real'
return card(real?'Trabalho real':'Estás em modo Treino',`<p>${real?'Primeira vez: regista cada saldo inicial (caixa, banco, quem deve, a quem se deve, stock). Depois regista o dia a dia.':'Para trabalhar com dados da empresa, muda para o modo real. O treino fica guardado à parte.'}</p>${bt('modo',real?'Voltar ao Treino':'Mudar para Trabalho real','',real?'':'p')}`)+registo(Object.keys(OPS))+card('Resumo',linhas([['Caixa',s.b('45')],['Banco',s.b('43')],['Resultado',s.lucro]]))+abertos(s.receber,'A receber',1)+abertos(s.pagar,'A pagar',0)+diario(s)+ferramentas(s)},
form:()=>{const s=livro(db.ops),feitas=AULAS.reduce((a,_,i)=>a+nota(i),0)
return card('Começa aqui',`<p>1. Lê <b>Aprender</b>. 2. Faz em <b>Praticar</b>. 3. Passa o <b>Teste</b>. 4. Cumpre as <b>Missões</b>.</p><p>Testes: <b>${feitas}/60</b> certas.</p>`)+card('Agora',linhas([['Dinheiro',s.dinheiro],['Lucro',s.lucro],['A receber',s.b('31')],['A pagar',s.passivo]]))+AULAS.map((a,i)=>[a,i]).sort((x,y)=>x[0].n-y[0].n).map(([a,i])=>`<a class="it" href="#m${i+1}"><span><small>Nível ${a.n}</small><br>${i+1}. ${a.t}</span><b>${nota(i)}/5</b></a>`).join('')+card('Treino relâmpago',`<p>${desafio[0]}</p><input id="dr" type="number" inputmode="numeric">${bt('drill','Responder','','p')}<p class="m" id="dr_r"></p>`)},
missoes:()=>{let i=0;for(const o of db.ops)if(i<MISSOES.length&&MISSOES[i][1](o))i++
return cfg.modo!=='treino'?card('Missões','<p>Só no modo Treino.</p>'):card(`Um mês de trabalho: ${i}/${MISSOES.length}`,MISSOES.map(([t],j)=>`<p class="${j<i?'ok':''}">${j<i?'✓':j===i?'▶':'○'} ${j<=i?t:'Missão bloqueada'}</p>`).join('')+(i===MISSOES.length?'<p><b>Mês fechado.</b> Vai ao módulo 8 e explica os indicadores.</p>':'<p>Faz as missões por ordem. Se já tinhas outros dados, apaga-os em Mais.</p>'))+registo(Object.keys(OPS))},
mais:()=>card('Modo e utilizador',`<p>Estás em <b>${cfg.modo==='treino'?'Treino':'Trabalho real'}</b>. Os dados dos dois modos são separados.</p>${bt('modo',cfg.modo==='treino'?'Mudar para Trabalho real':'Mudar para Treino','','p')}${campo('eu','O teu nome (fica em cada registo)','text',cfg.eu)}${bt('eu','Guardar nome')}`)+card('Cópia de segurança',`<p>Os dados ficam só neste aparelho e podem perder-se. Copia todas as semanas e guarda num sítio seguro.</p>${bt('exportar','Copiar cópia de segurança','','p')}<textarea id="saida" rows="4"></textarea>${bt('importar','Restaurar do texto colado')}${bt('apagar','Apagar os dados deste modo')}<p class="m">${msg}</p>`)+card('Como implementar numa empresa',EMPRESAS.map(([t,a,b,c,d])=>`<details><summary>${t}</summary><p><b>Base:</b> ${a}</p><p><b>Controlo:</b> ${b}</p><p><b>Prioridade:</b> ${c}</p><p><b>Arranque:</b> ${d}</p></details>`).join('')+'<details><summary>Em qualquer empresa: primeiro dia</summary><p>1. Pede autorização para usar qualquer ferramenta com dados da empresa. 2. Define o saldo inicial de caixa e banco com prova. 3. Lista quem deve e a quem se deve. 4. Combina quem aprova. 5. Regista diariamente. 6. Reconcilia e reporta ao fim do mês.</p></details><p><b>Limite:</b> isto é um sistema de estudo e controlo de apoio, num só aparelho e sem contas de utilizador. Não é software certificado nem substitui contabilista.</p>')+card('O teu CV (só o que já provaste)',(AULAS.map((_,i)=>nota(i)>=4?`<p>• ${CV[i]}</p>`:'').join('')||'<p>Ainda nada. Uma linha aparece quando acertares 4 de 5 no teste do módulo.</p>')+`<p>Antes de a escrever, explica o tema em voz alta sem olhar. ${bt('cv','Copiar linhas')}</p>`)}
function desenhar(){
const h=location.hash.slice(1)||'inicio',m=/^m(\d+)$/.exec(h),i=m?m[1]-1:-1
let html
if(AULAS[i]){const a=AULAS[i],t=cfg.tab||'aprender'
html=`<h2 class="tit">${i+1}. ${a.t}</h2><div class="tabs">${[['aprender','Aprender'],['praticar','Praticar'],['teste',`Teste ${nota(i)}/5`]].map(([k,n])=>bt('tab',n,k,k===t?'p':'')).join('')}</div>`+(t==='teste'?quiz(i):t==='praticar'?ferramenta(i,livro(db.ops)):card('A ideia',`<p>${a.ideia}</p>`)+card('Palavras, em português normal',a.termos.map(([n,d])=>`<details><summary>${n}</summary><p>${esc(d)}</p></details>`).join(''))+card('Como se faz no trabalho',`<ol>${a.passos.map(p=>`<li>${p}</li>`).join('')}</ol>`)+card('Frase para dizer ao chefe',`<p><b>“${a.chefe}”</b></p>`))}
else html=(VISTAS[h]||VISTAS.inicio)()
$('app').innerHTML=html
$('modo').textContent=(cfg.empresas.find(e=>e.id===cfg.emp)||cfg.empresas[0]).nome
$('modo').className=cfg.modo}
const copiar=t=>{const f=()=>{const x=$('saida');if(x){x.value=t;x.select()}};f();try{navigator.clipboard.writeText(t).catch(f)}catch(e){f()}}
let armado=''
const ACOES={
registar, desfazer:()=>{if(armado!=='d'){armado='d';return msg='Toca outra vez em Desfazer para apagar o último registo.'}db.ops.pop();salvar();msg='Último registo apagado.'},
tab:x=>{cfg.tab=x;msg='';salvar()},
quiz:x=>{const[i,j,n]=x.split('_').map(Number),k=i+'_'+j;if(cfg.feito[k]==null){cfg.feito[k]=n;salvar()}},
limpaquiz:x=>{for(let j=0;j<5;j++){delete cfg.feito[x+'_'+j];delete ordem[x+'_'+j]}salvar()},
orc:()=>{cfg.mes=val('o_mes')||hoje().slice(0,7);db.orc[cfg.mes]=Object.fromEntries(orcCampos.map(([k])=>[k,nv('o_'+k)]));salvar()},
modo:()=>{salvar();cfg.modo=cfg.modo==='treino'?'real':'treino';db=ler('tc_'+cfg.modo,null)||vazio();msg='';gravar('tc_cfg',cfg)},
eu:()=>{cfg.eu=val('eu');salvar()},
apagar:()=>{if(armado!=='a'){armado='a';return msg='Toca outra vez para apagar tudo deste modo. Não há volta.'}db=vazio();salvar();msg='Dados apagados.'},
importar:()=>{try{const d=JSON.parse(val('saida'));if(!Array.isArray(d.ops)||!d.ops.every(o=>OPS[o.op]&&typeof o.data==='string'))throw 0;livro(d.ops);db={...vazio(),...d};salvar();msg='Dados restaurados.'}catch(e){msg='O texto colado não é uma cópia válida.'}}}
const PARCIAIS={
exportar:()=>copiar(JSON.stringify(db)),csv:()=>copiar(csv(livro(db.ops))),rel:()=>copiar(relatorio(livro(db.ops))),copsaida:()=>copiar($('saida').value),
cv:()=>copiar(AULAS.map((_,i)=>nota(i)>=4?'• '+CV[i]:'').filter(Boolean).join('\n')),
conc:conciliar,gerar,
pe:()=>{const m=nv('pe_p')-nv('pe_v');$('pe_r').innerHTML=m>0?`${kz(nv('pe_f'))} ÷ ${kz(m)} = <b>${Math.ceil(nv('pe_f')/m)} unidades</b> (${kz(Math.ceil(nv('pe_f')/m)*nv('pe_p'))} em vendas).`:'O preço tem de ser maior que o custo variável, senão nunca há equilíbrio.'},
iva:()=>{const v=nv('c_v'),t=nv('c_t')/100;$('c_r').innerHTML=`Se ${kz(v)} é sem IVA: IVA ${kz(v*t)}, total <b>${kz(v*(1+t))}</b>.<br>Se já inclui IVA: base ${kz(v/(1+t))}, IVA ${kz(v-v/(1+t))}.<br>Retenção 6,5% sobre ${kz(v)}: ${kz(v*.065)}.`},
sal:()=>{const x=salario(nv('s_b'),nv('s_a'),nv('s_t'));$('s_r').innerHTML=linhas([['Total bruto',x.total],['INSS 3%',-x.inss],['Matéria colectável IRT',x.colet],['IRT',-x.irt],['Líquido a receber',x.liq,1],['INSS 8% da empresa',x.pat],['Custo total da empresa',x.custo,1]])},
conf:()=>{const t=nv('k_q')*nv('k_p')*(1+nv('k_i')/100),d=nv('k_t')-t;$('k_r').innerHTML=`Devia ser <b>${kz(t)}</b>. ${Math.abs(d)<1?'<span class="ok">✓ Certo.</span>':`<span class="x">✗ Diferença de ${kz(d)}.</span>`}`},
contar:()=>{const d=nv('cont')-livro(db.ops).b('45');$('cont_r').innerHTML=Math.abs(d)<1?'✓ Caixa certa.':`<span class="x">${d>0?'Sobra':'Falta'} ${kz(Math.abs(d))}. Regista, reporta e investiga.</span>`},
drill:()=>{if(val('dr')==='')return;const ok=Math.abs(nv('dr')-desafio[1])<1;$('dr_r').innerHTML=(ok?'✓ Certo. ':`✗ Era ${desafio[1].toLocaleString('pt-PT')}. `)+bt('novo','Outra')},
}
ACOES.novo=()=>{desafio=drill()}
document.addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b)return
const{a,x}=b.dataset
if(armado&&!['desfazer','apagar'].includes(a))armado=''
if(a==='copiar')return copiar(x),b.textContent='Copiado'
if(PARCIAIS[a])return PARCIAIS[a](x)
const n=db.ops.length;ACOES[a](x);if(a!=='desfazer'&&a!=='apagar')armado='';if(a==='registar'&&db.ops.length===n)return $('palpite').closest('section').querySelector('p.m').innerHTML=msg
const y=scrollY;desenhar();scrollTo(0,y)})
document.addEventListener('change',e=>{if(e.target.id==='opsel'){opSel=e.target.value;msg='';const y=scrollY;desenhar();scrollTo(0,y)}})
addEventListener('hashchange',()=>{msg='';cfg.tab='aprender';desenhar();scrollTo(0,0)})
