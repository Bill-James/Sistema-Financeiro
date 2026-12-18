const PC={'11':['Equipamentos (imobilizado)','A'],'18':['Amortizações acumuladas','A'],'26':['Mercadorias (stock)','A'],'31':['Clientes','A'],'32':['Fornecedores','P'],'33':['Empréstimos','P'],'341':['Estado: Imposto Industrial','P'],'342':['Estado: IRT retido','P'],'343':['Estado: INSS','P'],'344':['Estado: IVA cobrado','P'],'345':['Estado: IVA a deduzir','A'],'347':['Estado: retenções a recuperar','A'],'36':['Pessoal (salários a pagar)','P'],'43':['Banco','A'],'45':['Caixa','A'],'51':['Capital','C'],'58':['Levantamentos do dono','C'],'81':['Saldo de abertura','C'],'61':['Vendas','R'],'62':['Serviços prestados','R'],'71':['Custo das mercadorias vendidas','G'],'72':['Custos com pessoal','G'],'73':['Amortizações do exercício','G'],'75':['Outros custos operacionais','G'],'76':['Custos financeiros (juros)','G'],'87':['Imposto sobre o lucro','G']}
const IRT=[[1e7,2342250,.25],[5e6,1117250,.245],[25e5,517250,.24],[2e6,402250,.23],[15e5,292250,.22],[1e6,187250,.21],[5e5,87250,.2],[3e5,49250,.19],[2e5,31250,.18],[15e4,12500,.16]]
const irt=m=>{const e=IRT.find(x=>m>x[0]);return e?e[1]+(m-e[0])*e[2]:0}
const salario=(b,a=0,t=0)=>{const total=b+a+t,inss=total*.03,colet=Math.max(0,total-inss-Math.min(a,3e4)-Math.min(t,3e4)),imp=irt(colet);return{total,inss,colet,irt:imp,liq:total-inss-imp,pat:total*.08,custo:total*1.08}}
const num=x=>+x||0
const hoje=()=>new Date(Date.now()+36e5).toISOString().slice(0,10)
const soma=(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10)
const kz=n=>(Math.round(n)||0).toLocaleString('pt-PT')+' Kz'
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`)
const M=['45','43']
function livro(ops){
const s={saldo:{},diario:[],stock:{},receber:[],pagar:[],itens:{},fluxo:{ini:0,op:0,inv:0,fin:0},bens:[],erros:[]}
const b=c=>s.saldo[c]||0
const baixa=(lista,nome,v)=>{let inv=0;for(const x of lista){if(x.nome!==nome||!x.falta)continue;const d=Math.min(v,x.falta);x.falta-=d;v-=d;if(x.inv)inv+=d}return inv}
const item=n=>s.itens[n]||(s.itens[n]={venda:0,custo:0,qtd:0})
ops.forEach((o,i)=>{
const L=[],D=(c,v)=>v&&L.push([c,v,0]),C=(c,v)=>v&&L.push([c,0,v])
const meio=o.meio||'45',q=num(o.qtd)||1,base=o.preco!=null?q*num(o.preco):num(o.valor),iva=base*num(o.iva)/100,tot=base+iva
const pago=o.pago===''||o.pago==null?null:num(o.pago),nome=(o.quem||'').trim()||'Sem nome',art=(o.item||'').trim()||'Geral'
const aberto=(lista,falta)=>falta>.5&&lista.push({nome,falta,inv:o.op==='equip',venc:o.venc||soma(o.data,30),data:o.data,doc:o.doc||''})
if(o.op==='inicial'){const t=o.tipo||'45',c={cliente:'31',fornecedor:'32',stock:'26',equip:'11'}[t]||t;if(t==='fornecedor'||t==='33'){D('81',base);C(c,base)}else{D(c,base);C('81',base)}
if(t==='cliente')aberto(s.receber,base);if(t==='fornecedor')aberto(s.pagar,base);if(t==='33')s.emprestimoVenc=o.venc
if(t==='stock'){const k=s.stock[art]||(s.stock[art]={q:0,v:0});k.q+=q;k.v+=base}if(t==='equip')s.bens.push({nome:art,v:base,anos:4,data:o.data})}
if(o.op==='capital'){D(meio,base);C('51',base)}
if(o.op==='emprestimo'){D(meio,base);C('33',base);s.emprestimoVenc=o.venc}
if(o.op==='amortemp'){D('33',base);D('76',num(o.juros));C(meio,base+num(o.juros))}
if(o.op==='comprar'){const p=pago??tot;D('26',base);D('345',iva);C(meio,p);C('32',tot-p);const k=s.stock[art]||(s.stock[art]={q:0,v:0});k.q+=q;k.v+=base;aberto(s.pagar,tot-p)}
if(o.op==='vender'||o.op==='servico'){const ret=o.op==='servico'&&o.ret?base*.065:0,p=pago??tot-ret
D(meio,p);D('347',ret);D('31',tot-ret-p);C(o.op==='vender'?'61':'62',base);C('344',iva);aberto(s.receber,tot-ret-p)
const it=item(art);it.venda+=base;it.qtd+=q
if(o.op==='vender'){const k=s.stock[art]||{q:0,v:0},c=k.q?q*k.v/k.q:0;D('71',c);C('26',c);k.q-=q;k.v-=c;it.custo+=c}}
if(o.op==='receber'){D(meio,base);C('31',base);baixa(s.receber,nome,base)}
if(o.op==='pagarforn'){D('32',base);C(meio,base);const inv=baixa(s.pagar,nome,base);s.fluxo.inv-=inv;s.fluxo.op+=inv}
if(o.op==='despesa'){const p=pago??tot;D('75',base);D('345',iva);C(meio,p);C('32',tot-p);aberto(s.pagar,tot-p);if(o.direto==='direto'&&o.item)item(art).custo+=base}
if(o.op==='equip'){const p=pago??tot;D('11',base);D('345',iva);C(meio,p);C('32',tot-p);aberto(s.pagar,tot-p);s.bens.push({nome:art,v:base,anos:num(o.anos)||4,data:o.data})}
if(o.op==='amortizar'){D('73',base);C('18',base)}
if(o.op==='salario'){const x=salario(base,num(o.alim),num(o.transp));D('72',x.custo);C('36',x.liq);C('342',x.irt);C('343',x.inss+x.pat)}
if(o.op==='pagarsal'){D('36',base);C(meio,base)}
if(o.op==='pagarimp'){D(o.imposto,base);C(meio,base)}
if(o.op==='pagariva'){const liq=-b('344'),ded=b('345'),usa=Math.min(liq,ded);D('344',liq);C('345',usa);C(meio,liq-usa)}
if(o.op==='impind'){D('87',base);C('341',base)}
if(o.op==='transferir'){D(meio==='45'?'43':'45',base);C(meio,base)}
if(o.op==='levantar'){D('58',base);C(meio,base)}
for(const[c,d,h]of L)s.saldo[c]=b(c)+d-h
const mov=L.filter(l=>M.includes(l[0])).reduce((a,l)=>a+l[1]-l[2],0)
if(o.op!=='transferir')s.fluxo[o.op==='inicial'?'ini':['capital','emprestimo','amortemp','levantar'].includes(o.op)?'fin':o.op==='equip'?'inv':'op']+=mov
s.diario.push({i,o,L,mov})
for(const c of M)if(b(c)<-.5)s.erros.push(`${PC[c][0]} ficaria negativo`)
if(b('31')<-.5)s.erros.push('Estás a receber mais do que te devem')
if(b('32')>.5)s.erros.push('Estás a pagar mais do que deves')
if(b('33')>.5)s.erros.push('Estás a amortizar mais do que o empréstimo')
if(b('36')>.5)s.erros.push('Estás a pagar mais salários do que deves')
if(['342','343','341'].some(c=>b(c)>.5))s.erros.push('Estás a pagar mais imposto do que deves')
if(Object.values(s.stock).some(k=>k.q<0))s.erros.push('Não há stock suficiente desse artigo')})
const t=tipo=>Object.keys(PC).filter(c=>PC[c][1]===tipo).reduce((a,c)=>a+b(c),0)
s.b=b
s.vendas=-b('61');s.servicos=-b('62');s.receita=s.vendas+s.servicos;s.cmv=b('71');s.pessoal=b('72');s.amort=b('73');s.outros=b('75');s.juros=b('76');s.imposto=b('87')
s.lucro=-t('R')-t('G');s.ativo=t('A');s.passivo=-t('P');s.capital=-b('51');s.lev=b('58');s.proprio=-t('C')+s.lucro
s.dinheiro=b('45')+b('43')
s.ac=s.dinheiro+b('31')+b('26')+b('345')+b('347')
s.pnc=s.emprestimoVenc&&s.emprestimoVenc>soma(hoje(),365)?-b('33'):0
s.pc=s.passivo-s.pnc
s.ebitda=s.receita-s.cmv-s.pessoal-s.outros
return s}
function indicadores(s){
const r=(a,b)=>b>0?a/b:null,p=x=>x==null?'—':(x*100).toFixed(1)+'%',n=x=>x==null?'—':x.toFixed(2)
const lc=r(s.ac,s.pc),ls=r(s.ac-s.b('26'),s.pc),mb=r(s.receita-s.cmv,s.receita),ml=r(s.lucro,s.receita),roe=r(s.lucro,s.proprio),roa=r(s.lucro,s.ativo),end=r(s.passivo,s.ativo),fm=s.ac-s.pc,pmr=r(s.b('31'),s.receita)
return[
['Liquidez corrente',n(lc),'Activo corrente ÷ passivo corrente',lc==null?'Sem dívidas de curto prazo (ou sem dados).':`Por cada 1 Kz a pagar em breve, a empresa tem ${n(lc)} Kz para cobrir.`,lc==null?0:lc>=1.2?1:-1,'Se baixo: cobrar clientes, negociar prazos, adiar compras.'],
['Liquidez seca',n(ls),'(Activo corrente − stock) ÷ passivo corrente',ls==null?'Sem dívidas de curto prazo (ou sem dados).':`Sem contar vender o stock, há ${n(ls)} Kz para cada 1 Kz de dívida curta.`,ls==null?0:ls>=1?1:-1,'Se baixo: o dinheiro está preso em mercadoria.'],
['Margem bruta',p(mb),'(Receita − custo do vendido) ÷ receita',mb==null?'Ainda não há receitas.':`De cada 100 Kz vendidos, sobram ${(mb*100).toFixed(0)} depois de pagar o que foi vendido.`,mb==null?0:mb>0?1:-1,'Se baixa: rever preços ou fornecedores.'],
['Margem de lucro',p(ml),'Lucro ÷ receita',ml==null?'Ainda não há receitas.':`De cada 100 Kz vendidos, ${ml>=0?'ficam':'perdem-se'} ${Math.abs(ml*100).toFixed(0)} no fim de todos os custos.`,ml==null?0:ml>.1?1:-1,'Se baixa: ver no módulo 6 onde se gasta mais.'],
['ROE',p(roe),'Lucro ÷ capital próprio',roe==null?'Sem capital próprio positivo.':`O dinheiro dos donos rendeu ${p(roe)} no período registado.`,roe==null?0:roe>0?1:-1,'Comparar com o que o dono ganharia num depósito a prazo no mesmo período.'],
['ROA',p(roa),'Lucro ÷ activo total',roa==null?'Sem activos.':`Cada 100 Kz de bens geraram ${(roa*100).toFixed(0)} Kz de lucro.`,roa==null?0:roa>0?1:-1,'Se baixo: há bens parados ou pouco usados.'],
['Endividamento',p(end),'Passivo ÷ activo total',end==null?'Sem activos.':`${(end*100).toFixed(0)}% do que a empresa tem foi pago com dinheiro de terceiros.`,end==null?0:end<=.6?1:-1,'Se alto: evitar novos empréstimos e reduzir dívidas.'],
['Fundo de maneio (capital de giro)',kz(fm),'Activo corrente − passivo corrente',fm>=0?`Depois de pagar as dívidas curtas sobrariam ${kz(fm)} para a operação.`:`Faltam ${kz(-fm)} para pagar as dívidas curtas.`,fm>0?1:fm<0?-1:0,'Se negativo: reforçar capital ou renegociar prazos.'],
['EBITDA',kz(s.ebitda),'Receita − custos operacionais (sem juros, impostos, amortizações)',`A actividade em si ${s.ebitda>=0?'gera':'consome'} ${kz(Math.abs(s.ebitda))} antes de financiamento e impostos.`,s.ebitda>0?1:s.ebitda<0?-1:0,'EBITDA negativo significa que o próprio negócio não se paga.'],
['Clientes por cobrar',p(pmr),'Clientes ÷ receita',pmr==null?'Ainda não há receitas.':`${(pmr*100).toFixed(0)}% do que se facturou ainda não entrou.`,pmr==null?0:pmr<=.2?1:-1,'Se alto: cobrar os vencidos e pedir sinal nas próximas vendas.']]}
