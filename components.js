import { Utils } from './utils.js';
import { Database, db } from './db.js';

export const Components = {

    _getCategoryConfig: (catName) => {
        const cat = db.categorias.find(c => {
            const nome = typeof c === 'string' ? c : c.nome;
            return nome === catName;
        });
        if (cat && typeof cat === 'object') return { icone: cat.icone || 'fa-tag', cor: cat.cor || 'var(--c-text-secondary)' }; 
        return { icone: 'fa-tag', cor: 'var(--c-text-secondary)' };
    },

    _buildSummaryCard: (title, value, trendStr, isUp, iconClass, trendSubtitle) => {
        let iconColor = 'text-reserve bg-reserve/10'; 
        let trendColor = 'text-text-secondary';
        let trendIcon = 'fa-minus';

        if (title.toLowerCase().includes('receita')) {
            iconColor = 'text-success bg-success/10'; 
        } else if (title.toLowerCase().includes('despesa')) {
            iconColor = 'text-danger bg-danger/10'; 
        }

        if (trendStr) {
            trendColor = isUp ? 'text-success' : 'text-danger';
            trendIcon = isUp ? 'fa-arrow-trend-up' : 'fa-arrow-trend-down';
        }
        
        return `
        <div class="bg-surface p-6 rounded-[16px] border border-border shadow-soft hover:-translate-y-1 transition-transform duration-300 group">
            <div class="flex justify-between items-start mb-4">
                <div class="flex items-center gap-2">
                    <span class="text-text-primary text-xs font-black uppercase tracking-widest opacity-90">${Utils.escapeHTML(title)}</span>
                    ${trendStr ? `
                    <span class="${trendColor} text-[10px] font-bold flex items-center gap-1 font-mono">
                        <i class="fa-solid ${trendIcon}"></i> ${Utils.escapeHTML(trendStr)}%
                    </span>` : ''}
                </div>
                <div class="w-10 h-10 ${iconColor} rounded-[12px] flex items-center justify-center text-base shadow-sm group-hover:scale-110 transition-transform">
                    <i class="fa-solid ${iconClass}"></i>
                </div>
            </div>
            <h3 class="text-3xl font-bold text-text-primary mb-1 font-mono tracking-tight">${Utils.formatMoney(value)}</h3>
            <p class="text-[11px] text-text-secondary font-medium">${Utils.escapeHTML(trendSubtitle)}</p>
        </div>`;
    },
    
    _buildBankCard: (c, b, gasto) => {
        const pct = Math.min((gasto/c.limite)*100, 100);
        
        let bgColor = c.cor;
        if (!bgColor || bgColor === 'var(--c-brand-deep)') {
            bgColor = b.cor || '#1F0F42';
        }
        
        const searchStr = `${c.modelo || ''} ${b.instituicao || ''} ${c.nome || ''} ${b.nome || ''}`.toLowerCase();
        let bankLogoHtml = `<i class="fa-regular fa-credit-card mb-4 block text-2xl opacity-90 text-white"></i>`;
        
        if (searchStr.includes('ultravioleta')) {
            bgColor = '#111111'; 
            bankLogoHtml = `<div class="mb-4 h-8 flex items-center"><span class="font-bold text-xl tracking-tighter italic text-white opacity-90">nu <span class="text-[10px] font-medium not-italic uppercase tracking-widest ml-1 opacity-70">Ultravioleta</span></span></div>`;
        } else if (searchStr.includes('nubank')) {
            bgColor = '#8A05BE';
            bankLogoHtml = `<div class="mb-4 h-8 flex items-center"><span class="font-bold text-xl tracking-tighter italic text-white opacity-90">nu</span></div>`;
        } else if (searchStr.includes('itaú') || searchStr.includes('itau')) {
            bgColor = '#EC7000';
            bankLogoHtml = `<div class="mb-4 h-8 flex items-center"><span class="font-black text-lg italic text-white opacity-90">Itaú</span></div>`;
        } else if (searchStr.includes('inter')) {
            bgColor = '#FF7A00';
            bankLogoHtml = `<div class="mb-4 h-8 flex items-center"><span class="font-black text-xl tracking-tighter text-white opacity-90">inter</span></div>`;
        } else if (searchStr.includes('c6')) {
            bgColor = '#242424';
            bankLogoHtml = `<div class="mb-4 h-8 flex items-center"><span class="font-black text-lg tracking-widest border-2 border-white/80 px-2 rounded-lg text-white opacity-90">C6</span></div>`;
        } else if (searchStr.includes('santander')) {
            bgColor = '#CC0000';
            bankLogoHtml = `<div class="mb-4 h-8 flex items-center"><span class="font-bold text-lg flex items-center gap-1 text-white opacity-90"><div class="w-3 h-3 bg-white rounded-full"></div> Santander</span></div>`;
        } else if (searchStr.includes('bradesco')) {
            bgColor = '#CC092F';
            bankLogoHtml = `<div class="mb-4 h-8 flex items-center"><span class="font-black text-lg tracking-tight text-white opacity-90">bradesco</span></div>`;
        } else if (searchStr.includes('brasil') || searchStr.includes('ourocard') || searchStr.includes('bb')) {
            bgColor = '#003DA5';
            bankLogoHtml = `<div class="mb-4 h-8 flex items-center"><span class="font-black text-2xl tracking-tighter text-[#F9D342]">bb</span></div>`;
        } else if (searchStr.includes('caixa')) {
            bgColor = '#005CA9';
            bankLogoHtml = `<div class="mb-4 h-8 flex items-center"><span class="font-black text-xl tracking-tight text-[#F9D342] flex items-center gap-1"><span class="text-white text-lg">X</span> CAIXA</span></div>`;
        }

        return `
        <div data-key="${c.id}" class="mt-4 border border-border rounded-[16px] bg-surface shadow-soft hover:shadow-medium hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col group">
            <div class="p-5 text-white flex justify-between items-start relative overflow-hidden" style="background-color: ${bgColor};">
                <div class="relative z-10">
                    ${bankLogoHtml}
                    <h4 class="font-bold text-lg leading-tight font-primary text-white drop-shadow-md">${Utils.escapeHTML(c.nome)}</h4>
                    <p class="text-[10px] opacity-80 mt-1 uppercase tracking-wider font-medium text-white">${Utils.escapeHTML(b.nome)}</p>
                </div>
                <div class="absolute right-5 top-5 w-10 h-8 rounded bg-white/20 border border-white/30 flex flex-col justify-center items-start px-1 gap-[2px] z-10 shadow-sm">
                    <div class="w-full h-[1.5px] bg-white/40"></div>
                    <div class="w-full h-[1.5px] bg-white/40"></div>
                    <div class="w-full h-[1.5px] bg-white/40"></div>
                </div>
                <div class="absolute -right-10 -bottom-10 w-32 h-32 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
                <button data-action="delete" data-col="cartoes" data-id="${c.id}" class="absolute bottom-5 right-5 z-20 text-white/60 hover:text-white transition-colors opacity-0 group-hover:opacity-100 bg-black/20 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-sm"><i class="fa-regular fa-trash-can text-xs"></i></button>
            </div>
            <div class="p-5 space-y-3 flex-1">
                <div class="flex justify-between text-xs text-text-secondary"><span>Fechamento</span><span class="text-text-primary font-bold font-mono">Dia ${c.fechamento}</span></div>
                <div class="flex justify-between text-xs text-text-secondary"><span>Vencimento</span><span class="text-text-primary font-bold font-mono">Dia ${c.vencimento}</span></div>
                <div class="pt-3">
                    <div class="flex justify-between text-xs mb-1.5"><span class="text-text-secondary">Limite usado</span><span class="font-bold text-text-primary font-mono">${Utils.formatMoney(gasto)}</span></div>
                    <div class="w-full bg-border rounded-full h-[6px] overflow-hidden"><div class="bg-credit h-[6px] rounded-full" style="width: ${Utils.escapeHTML(pct)}%"></div></div>
                    <p class="text-[10px] text-text-secondary text-right mt-1 font-mono">de ${Utils.formatMoney(c.limite)}</p>
                </div>
            </div>
            <div class="p-5 pt-0 flex gap-3">
                <button data-action="openInvoiceDetails" data-id="${c.id}" class="flex-1 py-2.5 border border-border text-text-primary rounded-[12px] text-xs font-bold hover:bg-bg flex items-center justify-center gap-2 transition-colors"><i class="fa-solid fa-file-invoice-dollar"></i> Faturas</button>
                <button data-action="openCardExpenseModal" data-id="${c.id}" data-nome="${Utils.escapeHTML(c.nome)}" class="flex-1 py-2.5 bg-brand-medium text-white rounded-[12px] text-xs font-bold hover:bg-brand-dark flex items-center justify-center gap-2 transition-colors shadow-brand-glow"><i class="fa-solid fa-plus"></i> Lançar</button>
            </div>
        </div>`;
    },

    _buildBudgetCard: (o, gasto) => {
        const restante = o.limite - gasto; 
        const pctReal = (gasto / o.limite) * 100; 
        const pctBarra = Math.min(pctReal, 100);
        
        let tagHtml = '';
        let barColor = 'bg-reserve'; 
        if (pctReal > 100) { 
            tagHtml = '<span class="text-[10px] text-danger font-bold ml-2 flex items-center gap-1"><i class="fa-solid fa-triangle-exclamation"></i> Excedido</span>'; 
            barColor = 'bg-danger';
        } else if (pctReal > 80) { 
            tagHtml = '<span class="text-[10px] text-credit font-bold ml-2 flex items-center gap-1"><i class="fa-solid fa-triangle-exclamation"></i> Atenção</span>'; 
            barColor = 'bg-credit';
        }
        
        const catObj = Components._getCategoryConfig(o.categoria);

        return `
        <div data-key="${o.id}" class="bg-surface p-6 rounded-[16px] border border-border shadow-soft mb-4 hover:-translate-y-1 transition-all duration-300">
            <div class="flex justify-between items-start mb-4">
                <div class="flex items-center gap-4">
                    <div class="w-12 h-12 rounded-[12px] flex items-center justify-center text-lg shadow-sm text-white border border-border" style="background-color: ${catObj.cor || '#6C3BB6'}">
                        <i class="fa-solid ${catObj.icone}"></i>
                    </div>
                    <div>
                        <h4 class="font-bold text-text-primary text-base flex items-center mb-1 font-primary">${Utils.escapeHTML(o.categoria)} ${tagHtml}</h4>
                        <p class="text-sm text-text-secondary"><strong class="font-mono text-text-primary">${Utils.formatMoney(gasto)}</strong> de <span class="font-mono">${Utils.formatMoney(o.limite)}</span></p>
                    </div>
                </div>
                <div class="flex items-center gap-6">
                    <div class="text-right">
                        <span class="block font-bold text-text-primary text-base font-mono">${Utils.formatMoney(restante)}</span>
                        <span class="text-xs text-text-secondary">restante</span>
                    </div>
                    <div class="flex gap-2">
                        <button data-action="delete" data-col="orcamentos" data-id="${o.id}" class="text-border hover:text-danger transition-colors w-8 h-8 flex items-center justify-center rounded-lg hover:bg-bg"><i class="fa-solid fa-trash-can"></i></button>
                    </div>
                </div>
            </div>
            <div class="relative pt-2">
                <div class="overflow-hidden h-[6px] mb-2 text-xs flex rounded-full bg-border">
                    <div style="width:${pctBarra}%" class="shadow-none flex flex-col text-center whitespace-nowrap justify-center ${barColor} transition-all duration-500"></div>
                </div>
                <div class="text-right w-full text-text-secondary text-xs font-medium font-mono">${pctReal.toFixed(0)}% utilizado</div>
            </div>
        </div>`;
    },

    _buildGoalCard: (m, hoje) => {
        const pct = Math.min((m.atual/m.alvo)*100, 100); 
        let diasRestantes = 0; 
        let economiaMensal = 0; 
        let temPrazo = false;
        
        if (m.data) { 
            const diffTime = new Date(m.data) - hoje; 
            diasRestantes = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
            temPrazo = diasRestantes > 0; 
            if(temPrazo) { 
                const mesesRestantes = diasRestantes / 30; 
                const falta = m.alvo - m.atual; 
                if(falta > 0) economiaMensal = falta / mesesRestantes; 
            } 
        }
        
        return `
        <div data-key="${m.id}" class="bg-surface rounded-[16px] p-6 border border-border shadow-soft relative group hover:-translate-y-1 transition-all duration-300">
            <div class="flex justify-between items-start mb-6">
                <div class="flex gap-4">
                    <div class="w-12 h-12 bg-bg rounded-[12px] flex items-center justify-center text-investment text-xl border border-border"><i class="fa-regular fa-star"></i></div>
                    <div>
                        <h4 class="font-bold text-text-primary text-lg font-primary">${Utils.escapeHTML(m.nome)}</h4>
                        <p class="text-sm text-text-secondary font-medium">${temPrazo ? `<span class="font-mono">${diasRestantes}</span> dias restantes` : 'Sem prazo definido'}</p>
                    </div>
                </div>
                <button data-action="delete" data-col="metas" data-id="${m.id}" class="text-border hover:text-danger transition-colors"><i class="fa-solid fa-trash-can"></i></button>
            </div>
            <div class="mb-6">
                <div class="flex justify-between text-sm mb-2"><span class="font-bold text-text-primary">Progresso</span><span class="font-bold text-text-primary font-mono">${pct.toFixed(1)}%</span></div>
                <div class="w-full bg-border rounded-full h-[6px]"><div class="bg-investment h-[6px] rounded-full transition-all duration-1000" style="width: ${Utils.escapeHTML(pct)}%"></div></div>
            </div>
            <div class="grid grid-cols-2 gap-4 mb-6">
                <div class="bg-bg border border-border p-4 rounded-[12px]"><p class="text-xs text-text-secondary mb-1">Atual</p><p class="font-bold text-text-primary font-mono">${Utils.formatMoney(m.atual)}</p></div>
                <div class="bg-bg border border-border p-4 rounded-[12px]"><p class="text-xs text-text-secondary mb-1">Meta</p><p class="font-bold text-text-primary font-mono">${Utils.formatMoney(m.alvo)}</p></div>
            </div>
            ${temPrazo && m.atual < m.alvo ? `<div class="bg-bg border border-border rounded-[12px] p-4 mb-6"><p class="text-xs font-bold text-investment flex items-center gap-2 mb-1"><i class="fa-solid fa-arrow-trend-up"></i> Planejamento</p><p class="text-xs text-text-secondary leading-relaxed">Poupe <strong class="text-investment font-mono">${Utils.formatMoney(economiaMensal)}/mês</strong> para atingir o objetivo.</p></div>` : ''}
            <button data-action="openDepositModal" data-id="${m.id}" data-nome="${Utils.escapeHTML(m.nome)}" class="w-full py-3 bg-brand-medium hover:bg-brand-dark text-white font-bold rounded-[12px] transition-all flex items-center justify-center gap-2 shadow-brand-glow hover:-translate-y-0.5"><i class="fa-solid fa-plus"></i> Depositar</button>
        </div>`;
    },

    contatosPage: (contatos) => {
        const listHtml = contatos.map(c => `
            <div data-key="${c.id}" class="flex items-center justify-between p-4 bg-surface border border-border rounded-[16px] shadow-soft mb-3 group hover:-translate-y-0.5 transition-all">
                <div class="flex items-center gap-4">
                    <div class="w-10 h-10 bg-bg text-text-secondary rounded-[12px] flex items-center justify-center border border-border"><i class="fa-solid fa-address-book"></i></div>
                    <div>
                        <h4 class="font-bold text-text-primary text-sm font-primary">${Utils.escapeHTML(c.nome)}</h4>
                        <p class="text-xs text-text-secondary font-mono mt-0.5 tracking-wider">${Utils.escapeHTML(c.documento || 'Documento não informado')}</p>
                    </div>
                </div>
                <button data-action="delete" data-col="contatos" data-id="${c.id}" class="text-border hover:text-danger w-8 h-8 flex items-center justify-center rounded-lg hover:bg-bg transition-colors"><i class="fa-solid fa-trash-can"></i></button>
            </div>
        `).join('');

        const emptyState = `
            <div class="text-center py-16 px-6 bg-surface rounded-[16px] border border-border shadow-soft flex flex-col items-center justify-center mt-6">
                <div class="w-20 h-20 bg-bg text-brand-medium border border-border rounded-full flex items-center justify-center text-3xl mb-4 shadow-inner">
                    <i class="fa-regular fa-address-book"></i>
                </div>
                <h4 class="font-bold text-text-primary text-lg mb-2 font-primary">Nenhum contato registrado</h4>
                <p class="text-sm text-text-secondary mb-6 max-w-sm">Associe nomes, CPFs ou CNPJs às suas transações para um controle financeiro mais detalhado.</p>
                <button data-action="openModal" data-modal="modal-contato" class="bg-brand-medium hover:bg-brand-dark text-white px-6 py-2.5 rounded-[12px] font-bold shadow-soft transition-all hover:-translate-y-0.5">Criar Registro</button>
            </div>
        `;

        return `<div>${contatos.length ? listHtml : emptyState}</div>`;
    },

    categoriesPage: (db, state) => {
        const hoje = new Date();
        const trMes = Database.getTransacoesPorMes(hoje.getFullYear(), hoje.getMonth()).filter(t => t.tipo === 'despesa');
        const gastosPorCat = {};
        let totalDespesas = 0;

        trMes.forEach(t => { 
            if(!gastosPorCat[t.categoria]) gastosPorCat[t.categoria] = 0; 
            gastosPorCat[t.categoria] += t.valor;
            totalDespesas += t.valor;
        });

        const mesAnt = hoje.getMonth() === 0 ? 11 : hoje.getMonth() - 1;
        const anoAnt = hoje.getMonth() === 0 ? hoje.getFullYear() - 1 : hoje.getFullYear();
        const trMesAnt = Database.getTransacoesPorMes(anoAnt, mesAnt).filter(t => t.tipo === 'despesa');
        const gastosMesAnt = {};
        trMesAnt.forEach(t => { 
            if(!gastosMesAnt[t.categoria]) gastosMesAnt[t.categoria] = 0; 
            gastosMesAnt[t.categoria] += t.valor;
        });

        const sortedCats = Object.entries(gastosPorCat).sort((a,b) => b[1] - a[1]);
        
        const progressHtml = sortedCats.length > 0 ? sortedCats.map((c) => {
            const catName = c[0];
            const current = c[1];
            const previous = gastosMesAnt[catName] || 0;
            const catObj = Components._getCategoryConfig(catName);
            
            const percentage = totalDespesas > 0 ? (current / totalDespesas) * 100 : 0;
            const variation = previous > 0 ? ((current - previous) / previous) * 100 : 0;
            
            let varClass = 'text-text-secondary bg-bg';
            let varText = '—';
            if (variation > 0) { varClass = 'text-danger bg-danger/10'; varText = `+${variation.toFixed(0)}%`; }
            else if (variation < 0) { varClass = 'text-success bg-success/10'; varText = `${variation.toFixed(0)}%`; }

            return `
            <div class="flex items-center justify-between gap-4 group mb-4 last:mb-0">
                <div class="flex items-center gap-4 w-[140px] md:w-1/3 shrink-0">
                    <div class="w-12 h-12 rounded-[14px] flex items-center justify-center text-white text-lg shadow-sm shrink-0 border border-border" style="background-color: ${catObj.cor}">
                        <i class="fa-solid ${catObj.icone}"></i>
                    </div>
                    <span class="text-sm font-bold text-text-primary truncate" title="${Utils.escapeHTML(catName)}">${Utils.escapeHTML(catName)}</span>
                </div>
                <div class="w-24 text-right shrink-0">
                    <span class="text-sm font-bold text-text-primary font-mono">${Utils.formatMoney(current)}</span>
                </div>
                <div class="flex-1 h-2 bg-border rounded-full overflow-hidden hidden sm:block">
                    <div class="h-full rounded-full transition-all duration-1000" style="width: ${percentage}%; background-color: ${catObj.cor}"></div>
                </div>
                <div class="w-16 text-right shrink-0">
                    <span class="text-[10px] font-bold ${varClass} font-mono px-2 py-1 rounded-md border border-border/50">${varText}</span>
                </div>
            </div>`;
        }).join('') : '<p class="text-sm text-text-secondary text-center py-6 border border-dashed border-border rounded-[12px] bg-bg mt-4">Nenhuma despesa registrada neste mês.</p>';

        const catList = db.categorias.map(c => {
            const isString = typeof c === 'string';
            const nome = isString ? c : (c.nome || 'Categoria Desconhecida');
            const icone = isString ? 'fa-tag' : (c.icone || 'fa-tag');
            const cor = isString ? '#9CA3AF' : (c.cor || '#9CA3AF');
            const id = isString ? c : c.id;
            
            return `
            <div data-key="cat_config_${id}" class="flex items-center justify-between p-4 border border-border bg-bg hover:bg-surface rounded-[16px] transition-colors group shadow-sm mb-3 last:mb-0">
                <div class="flex items-center gap-4">
                    <div class="w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-sm shrink-0 text-lg border border-border" style="background-color: ${cor}">
                        <i class="fa-solid ${icone}"></i>
                    </div>
                    <p class="font-bold text-text-primary text-[15px] truncate max-w-[200px]">${Utils.escapeHTML(nome)}</p>
                </div>
                <button data-action="delete" data-col="categorias" data-id="${id}" class="text-text-secondary hover:text-danger hover:bg-danger/10 transition-colors w-10 h-10 flex items-center justify-center rounded-xl border border-transparent hover:border-danger/20"><i class="fa-solid fa-trash-can"></i></button>
            </div>
            `;
        }).join('');

        return `
        <div class="flex flex-col lg:flex-row gap-8 mb-8 items-start">
            <div class="w-full lg:w-3/5 xl:w-2/3 bg-surface p-6 md:p-8 rounded-[24px] border border-border shadow-soft flex flex-col overflow-hidden">
                <h3 class="text-xl font-bold text-text-primary mb-8 font-primary">Despesas por Categoria</h3>
                <div class="flex flex-col xl:flex-row items-center gap-10 mb-10">
                    <div class="relative w-56 h-56 shrink-0 flex items-center justify-center">
                        <canvas id="categoriasPageChart"></canvas>
                    </div>
                    <div class="flex-1 w-full space-y-4 overflow-hidden">
                        ${sortedCats.slice(0, 5).map(c => {
                            const pct = totalDespesas > 0 ? (c[1] / totalDespesas) * 100 : 0;
                            const catObj = Components._getCategoryConfig(c[0]);
                            return `
                            <div class="flex items-center gap-4 p-4 bg-bg rounded-[16px] border border-border shadow-sm">
                                <div class="w-5 h-5 rounded-full shadow-sm shrink-0 border border-white/20" style="background-color: ${catObj.cor}"></div>
                                <span class="text-[15px] font-bold text-text-primary flex-1 truncate">${Utils.escapeHTML(c[0])}</span>
                                <span class="text-sm font-bold text-text-secondary font-mono shrink-0 bg-surface px-3 py-1 rounded-lg border border-border">${pct.toFixed(1)}%</span>
                            </div>`;
                        }).join('')}
                        ${sortedCats.length === 0 ? '<p class="text-sm text-text-secondary text-center py-4 bg-bg rounded-[16px] border border-dashed border-border">Sem dados no período.</p>' : ''}
                    </div>
                </div>
                
                <div class="border-t border-border pt-8 mt-auto">
                    <h4 class="text-xs font-bold text-text-secondary uppercase tracking-wider mb-6">Progresso do Mês Atual</h4>
                    <div class="max-h-[400px] overflow-y-auto pr-4 scrollbar-hide">
                        ${progressHtml}
                    </div>
                </div>
            </div>

            <div class="w-full lg:w-2/5 xl:w-1/3 bg-surface p-6 md:p-8 rounded-[24px] border border-border shadow-soft flex flex-col overflow-hidden">
                <div class="flex justify-between items-center mb-8">
                    <h3 class="text-xl font-bold text-text-primary font-primary">Categorias Ativas</h3>
                    <button data-action="openModal" data-modal="modal-categoria" class="bg-brand-medium text-white px-4 py-2 rounded-[10px] text-sm font-bold hover:bg-brand-dark transition-colors shadow-soft flex items-center gap-2"><i class="fa-solid fa-plus"></i> Nova</button>
                </div>
                
                <div class="flex-1">
                    <div class="max-h-[700px] overflow-y-auto pr-2 scrollbar-hide">
                        ${catList || '<p class="text-center py-6 text-sm text-text-secondary">Nenhuma categoria registrada.</p>'}
                    </div>
                </div>
            </div>
        </div>`;
    },

    dashboardCards: (atual, anterior) => {
        const calcTrend = (a, b) => {
            if (b === 0) return { val: a > 0 ? 100 : 0, isUp: a > 0 };
            const diff = ((a - b) / b) * 100;
            return { val: Math.abs(diff).toFixed(1), isUp: diff >= 0 };
        };

        const recT = calcTrend(atual.receitas, anterior.receitas);
        const desT = calcTrend(atual.despesas, anterior.despesas);

        return `
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            ${Components._buildSummaryCard('Receitas', atual.receitas, recT.val, recT.isUp, 'fa-arrow-trend-up', 'vs período anterior')}
            ${Components._buildSummaryCard('Despesas', atual.despesas, desT.val, !desT.isUp, 'fa-arrow-trend-down', 'vs período anterior')}
            ${Components._buildSummaryCard('Saldo Disponível', atual.saldo, null, null, 'fa-wallet', 'atual em conta')}
        </div>`;
    },

    insightsSection: (mentoria) => {
        let btnHtml = '';
        if (mentoria.onboardingAction) {
            const { label, action, modal, type } = mentoria.onboardingAction;
            btnHtml = `<button data-action="${action}" data-modal="${modal}" ${type ? `data-type="${type}"` : ''} class="mt-5 w-full sm:w-auto bg-white text-brand-deep font-bold px-8 py-3.5 rounded-[12px] shadow-dark-glow hover:shadow-white-glow transition-all flex items-center justify-center gap-2 hover:-translate-y-1"><i class="fa-solid fa-bolt"></i> ${label}</button>`;
        }

        const meses = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
        const mesAtual = meses[new Date().getMonth()];
        const trendBadge = mentoria.trend > 0 ? `<span class="bg-success text-white px-2 py-0.5 rounded-md text-[10px] ml-2 shadow-sm whitespace-nowrap">▲ +${mentoria.trend} pts</span>` : (mentoria.trend < 0 ? `<span class="bg-danger text-white px-2 py-0.5 rounded-md text-[10px] ml-2 shadow-sm whitespace-nowrap">▼ ${mentoria.trend} pts</span>` : '');

        return `
        <div class="rounded-[20px] shadow-soft overflow-hidden mb-8 relative" style="background: linear-gradient(135deg, var(--c-brand-deep) 0%, var(--c-brand-dark) 100%); color: #FFFFFF;">
            <div class="p-8 flex flex-col md:flex-row gap-8 items-center relative z-10">
                <div class="flex flex-col items-center text-center shrink-0 w-40">
                    <div class="w-24 h-24 rounded-full flex items-center justify-center text-4xl shadow-inner border border-brand-medium" style="background-color: #6C3BB6; color: #FFFFFF; font-family: 'Playfair Display', serif;">
                        ${mentoria.score}
                    </div>
                    <span class="text-[10px] font-black uppercase tracking-widest text-brand-soft mt-4 flex items-center justify-center flex-wrap gap-1">Diagnóstico Estratégico <br> ${mesAtual} ${trendBadge}</span>
                    <span class="text-sm font-bold mt-2 text-white bg-black/20 px-3 py-1 rounded-full border border-white/10">${mentoria.classification}</span>
                </div>

                <div class="flex-1 space-y-5 md:border-l md:border-brand-medium/30 md:pl-8 w-full">
                    <div class="space-y-3">
                        ${mentoria.insights.map(insight => `
                            <div class="flex gap-3 items-start">
                                <i class="fa-solid fa-angle-right mt-1 text-[10px] text-brand-soft"></i>
                                <p class="text-sm text-white/90 leading-relaxed font-medium">${Utils.escapeHTML(insight)}</p>
                            </div>
                        `).join('')}
                    </div>
                    
                    <div class="bg-black/20 p-5 rounded-[16px] border border-white/10 backdrop-blur-sm shadow-inner">
                        <h4 class="text-[10px] font-black uppercase mb-2 flex items-center gap-2 text-brand-soft">
                            <i class="fa-solid fa-crosshairs"></i> Diretriz Executiva
                        </h4>
                        <p class="text-[15px] font-bold text-white leading-tight font-mentor tracking-wide">${Utils.escapeHTML(mentoria.recommendation)}</p>
                        ${btnHtml}
                    </div>
                </div>
            </div>
            <div class="absolute -right-20 -bottom-20 w-64 h-64 rounded-full blur-[100px] opacity-20 pointer-events-none bg-brand-soft"></div>
        </div>`;
    },

    dashboardPillars: (pillars) => {
        const getPillarConfig = (score, name) => {
            let status, icon, color;
            if (score >= 80) status = 'Excelente'; 
            else if (score >= 60) status = 'Equilibrado'; 
            else if (score >= 40) status = 'Atenção'; 
            else status = 'Crítico'; 

            if(name === 'fluxoCaixa') { icon = 'fa-arrow-trend-up'; color = 'text-reserve'; } 
            else if(name === 'reservas') { icon = 'fa-shield-halved'; color = 'text-investment'; } 
            else if(name === 'credito') { icon = 'fa-credit-card'; color = 'text-credit'; } 
            else if(name === 'futuro') { icon = 'fa-road'; color = 'text-text-secondary'; } 

            return { status, icon, color };
        };

        const renderCard = (key, title, desc) => {
            const score = pillars[key];
            const cfg = getPillarConfig(score, key);
            
            let feedbackText = 'text-text-secondary';
            if(cfg.status === 'Excelente') feedbackText = 'text-success';
            if(cfg.status === 'Crítico') feedbackText = 'text-danger';

            return `
            <div class="bg-surface p-5 rounded-[16px] border border-border shadow-soft hover:-translate-y-1 transition-all flex flex-col justify-between group">
                <div class="flex justify-between items-start mb-4">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-[12px] bg-bg border border-border ${cfg.color} flex items-center justify-center text-lg shadow-sm">
                            <i class="fa-solid ${cfg.icon}"></i>
                        </div>
                        <div>
                            <h4 class="font-black text-text-primary text-[13px] uppercase tracking-wide font-primary">${title}</h4>
                            <span class="text-[9px] font-black uppercase tracking-wider ${feedbackText}">${cfg.status}</span>
                        </div>
                    </div>
                    <span class="text-xl font-black font-mono text-text-primary">${score}<span class="text-xs text-text-secondary font-sans">/100</span></span>
                </div>
                <div>
                    <div class="w-full bg-border rounded-full h-[6px] mb-2.5 overflow-hidden">
                        <div class="bg-text-primary h-[6px] rounded-full transition-all duration-1000" style="width: ${score}%"></div>
                    </div>
                    <p class="text-[10px] text-text-secondary leading-relaxed font-bold opacity-80">${desc}</p>
                </div>
            </div>`;
        };

        return `
        <div class="mb-10">
            <h3 class="font-bold text-text-primary text-base mb-4 tracking-tight flex items-center gap-2 font-primary">
                <i class="fa-solid fa-chart-column text-brand-medium"></i> Pilares Estratégicos
            </h3>
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                ${renderCard('fluxoCaixa', 'Fluxo de Caixa', 'Margem de manobra financeira.')}
                ${renderCard('reservas', 'Reservas', 'Blindagem contra imprevistos.')}
                ${renderCard('credito', 'Crédito', 'Dependência de terceiros.')}
                ${renderCard('futuro', 'O Futuro', 'Peso dos parcelamentos.')}
            </div>
        </div>
        `;
    },

    dashboardCategories: (transacoesPeriodoAtual) => {
        const cats = {};
        transacoesPeriodoAtual.filter(t => t.tipo === 'despesa').forEach(t => { 
            cats[t.categoria] = (cats[t.categoria] || 0) + t.valor; 
        });
        
        const sortedCats = Object.entries(cats).sort((a,b) => b[1] - a[1]).slice(0, 7); 
        const maxVal = sortedCats.length > 0 ? sortedCats[0][1] : 1;

        const listHtml = sortedCats.map(c => {
            const pctBar = (c[1] / maxVal) * 100;
            const catObj = Components._getCategoryConfig(c[0]);
            
            return `
            <div data-key="cat_${Utils.escapeHTML(c[0])}" class="flex items-center gap-4 py-3 group">
                <div class="w-10 h-10 rounded-[12px] flex items-center justify-center text-white bg-bg border border-border text-sm shadow-sm group-hover:scale-110 transition-transform" style="background-color: ${catObj.cor}">
                    <i class="fa-solid ${catObj.icone}"></i>
                </div>
                <div class="w-28 text-sm font-medium text-text-primary">${Utils.escapeHTML(c[0])}</div>
                <div class="w-24 text-sm font-bold text-text-primary text-right pr-4 font-mono">${Utils.formatMoney(c[1]).replace(',00','')}</div>
                <div class="flex-1 flex items-center gap-3">
                    <div class="w-full bg-border rounded-full h-[6px] flex-1">
                        <div class="h-[6px] rounded-full transition-all duration-1000" style="width: ${Utils.escapeHTML(pctBar)}%; background-color: ${catObj.cor}"></div>
                    </div>
                </div>
            </div>`;
        }).join('');

        const emptyState = `
            <div class="text-center py-10 px-4 bg-bg rounded-[16px] border border-dashed border-border">
                <i class="fa-solid fa-chart-pie text-brand-soft text-4xl mb-3 block"></i>
                <p class="text-sm text-text-secondary">Sem despesas registradas no período.</p>
            </div>
        `;

        return `
        <div class="bg-surface p-6 rounded-[16px] border border-border shadow-soft">
            <div class="flex justify-between items-center mb-6">
                <h3 class="font-bold text-text-primary text-lg font-primary">Principais Categorias</h3>
                <button data-action="navigate" data-payload="Categorias" class="text-sm font-bold text-text-secondary hover:text-text-primary transition-colors">Ver todas &rarr;</button>
            </div>
            <div class="space-y-1">
                ${listHtml || emptyState}
            </div>
        </div>`;
    },

    dashboardRecentTransactions: (transacoes, mentoria = null) => {
        const grouped = {};
        transacoes.forEach(t => {
            let dataObj = new Date();
            if (t.data) {
                const parsed = new Date(t.data + 'T12:00:00');
                if (!isNaN(parsed.getTime())) dataObj = parsed;
            }
            
            let dataFormatada;
            try {
                dataFormatada = dataObj.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'short' }).toUpperCase();
            } catch(e) {
                dataFormatada = 'DATA INVÁLIDA';
            }

            if(!grouped[dataFormatada]) grouped[dataFormatada] = [];
            grouped[dataFormatada].push(t);
        });

        let listHtml = '';
        let txCount = 0;
        let interventionAdded = false;

        for (const [data, items] of Object.entries(grouped)) {
            listHtml += `<div class="mt-6 first:mt-0" data-key="group_${data}"><h4 class="text-[10px] font-bold text-text-secondary tracking-wider mb-3 uppercase">${Utils.escapeHTML(data)}</h4>`;
            
            items.forEach(t => {
                const isRec = t.tipo === 'receita';
                const signal = isRec ? '+' : '-';
                const valColor = isRec ? 'text-success' : 'text-danger'; 
                const txId = t.codigoRef || `TX-${t.id.toString(36).substring(0,6).toUpperCase()}`;
                
                const catObj = Components._getCategoryConfig(t.categoria);

                listHtml += `
                <div data-key="${t.id}" class="flex items-center justify-between py-3 border-b border-bg last:border-0 hover:bg-bg px-2 -mx-2 rounded-[12px] transition-colors cursor-pointer group">
                    <div class="flex items-center gap-4">
                        <div class="w-10 h-10 rounded-[12px] flex items-center justify-center text-white border border-border" style="background-color: ${catObj.cor}">
                            <i class="fa-solid ${catObj.icone}"></i>
                        </div>
                        <div>
                            <div class="flex items-center gap-2">
                                <p class="text-sm font-bold text-text-primary leading-tight font-primary">${Utils.escapeHTML(t.desc)}</p>
                                <span class="text-[9px] font-mono text-text-secondary bg-surface border border-border px-1.5 py-0.5 rounded" title="ID de Registro">#${txId}</span>
                            </div>
                            <span class="text-[9px] font-bold px-1.5 py-0.5 rounded mt-1 inline-block uppercase tracking-wider text-white" style="background-color: ${catObj.cor}99">${Utils.escapeHTML(t.categoria)}</span>
                        </div>
                    </div>
                    <div class="text-right flex flex-col items-end">
                        <span class="block text-sm font-bold ${valColor} font-mono tracking-tight">${signal} ${Utils.formatMoney(t.valor)}</span>
                        <button data-action="openEditModal" data-id="${t.id}" class="text-[10px] text-brand-medium hover:text-brand-deep opacity-0 group-hover:opacity-100 transition-opacity mt-1 block font-medium"><i class="fa-solid fa-pen mr-1"></i> Detalhes</button>
                    </div>
                </div>`;
                
                txCount++;

                if (!interventionAdded && txCount === 2 && mentoria && !mentoria.isOnboarding && mentoria.insights && mentoria.insights.length > 0) {
                    const insightText = mentoria.insights[mentoria.insights.length - 1];
                    listHtml += `
                    <div class="my-4 p-4 rounded-[16px] bg-brand-soft/20 border border-brand-medium/30 flex items-start gap-4 relative overflow-hidden group">
                        <div class="absolute -right-6 -top-6 w-24 h-24 bg-brand-medium/10 rounded-full blur-xl pointer-events-none"></div>
                        <div class="w-10 h-10 rounded-full bg-brand-deep text-brand-soft flex items-center justify-center text-lg shadow-sm shrink-0 border border-brand-medium/50 font-mentor">A</div>
                        <div>
                            <h4 class="text-[10px] font-black uppercase tracking-widest text-brand-deep mb-1 opacity-80">Insight em tempo real</h4>
                            <p class="text-[13px] font-bold text-text-primary leading-tight font-primary pr-2">${Utils.escapeHTML(insightText)}</p>
                        </div>
                    </div>`;
                    interventionAdded = true;
                }
            });
            listHtml += `</div>`;
        }

        const emptyState = `
            <div class="text-center py-10 px-4 bg-bg rounded-[16px] border border-dashed border-border">
                <i class="fa-solid fa-receipt text-brand-soft text-4xl mb-3 block"></i>
                <p class="text-sm text-text-secondary">Nenhuma transação no período.</p>
            </div>
        `;

        return `
        <div class="bg-surface p-6 rounded-[16px] border border-border shadow-soft">
            <div class="flex justify-between items-center mb-2">
                <h3 class="font-bold text-text-primary text-lg font-primary">Transações Recentes</h3>
                <button data-action="navigate" data-payload="Transacoes" class="text-sm font-bold text-text-secondary hover:text-text-primary transition-colors">Ver todas &rarr;</button>
            </div>
            <div>
                ${listHtml || emptyState}
            </div>
        </div>`;
    },

    filtersSection: (f, bancos, categorias = [], cartoes = []) => {
        const meses = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
        
        let selectContaOptions = '<option value="">Todos</option>';
        if(bancos && bancos.length > 0) {
            selectContaOptions += '<optgroup label="Contas Bancárias">';
            selectContaOptions += bancos.map(b => {
                const displayName = b.instituicao && b.instituicao !== 'Outro' ? `${Utils.escapeHTML(b.instituicao)} (${Utils.escapeHTML(b.nome)})` : Utils.escapeHTML(b.nome);
                return `<option value="banco_${b.id}" ${f.bancoId === 'banco_'+b.id ? 'selected' : ''}>${displayName}</option>`;
            }).join('');
            selectContaOptions += '</optgroup>';
        }
        if(cartoes && cartoes.length > 0) {
            selectContaOptions += '<optgroup label="Cartões de Crédito">';
            selectContaOptions += cartoes.map(c => `<option value="cartao_${c.id}" ${f.bancoId === 'cartao_'+c.id ? 'selected' : ''}>${Utils.escapeHTML(c.nome)}</option>`).join('');
            selectContaOptions += '</optgroup>';
        }

        return `
        <div class="flex flex-col lg:flex-row gap-4 items-end">
            <div class="flex-1 w-full"><label class="block text-xs font-bold text-text-secondary mb-1 uppercase tracking-wider">Buscar</label><div class="relative"><i class="fa-solid fa-magnifying-glass absolute left-3 top-3 text-text-secondary"></i><input type="text" placeholder="Ex: Mercado, Uber..." value="${Utils.escapeHTML(f.desc)}" data-input="setFilterDesc" class="w-full pl-10 p-2.5 bg-surface border border-border rounded-[12px] text-sm focus:outline-none focus:border-brand-medium transition-all text-text-primary"></div></div>
            <div class="w-full lg:w-40"><label class="block text-xs font-bold text-text-secondary mb-1 uppercase tracking-wider">Mês</label><select data-change="setFilter" data-filter-key="mes" class="w-full p-2.5 bg-surface border border-border rounded-[12px] text-sm focus:outline-none focus:border-brand-medium text-text-primary"><option value="">Todos</option>${meses.map((m, i) => `<option value="${i}" ${f.mes === i.toString() ? 'selected' : ''}>${m}</option>`).join('')}</select></div>
            <div class="w-full lg:w-48"><label class="block text-xs font-bold text-text-secondary mb-1 uppercase tracking-wider">Categoria</label><select data-change="setFilter" data-filter-key="categoria" class="w-full p-2.5 bg-surface border border-border rounded-[12px] text-sm focus:outline-none focus:border-brand-medium text-text-primary"><option value="">Todas</option>${categorias.map(c => {
                const nome = typeof c === 'string' ? c : c.nome;
                return `<option value="${Utils.escapeHTML(nome)}" ${f.categoria === nome ? 'selected' : ''}>${Utils.escapeHTML(nome)}</option>`;
            }).join('')}</select></div>
            <div class="w-full lg:w-48"><label class="block text-xs font-bold text-text-secondary mb-1 uppercase tracking-wider">Conta/Cartão</label><select data-change="setFilter" data-filter-key="bancoId" class="w-full p-2.5 bg-surface border border-border rounded-[12px] text-sm focus:outline-none focus:border-brand-medium text-text-primary">${selectContaOptions}</select></div>
            <div class="w-full lg:w-auto"><button data-action="clearFilters" class="w-full lg:w-auto px-4 py-2.5 bg-bg text-text-primary hover:bg-border rounded-[12px] text-sm font-bold transition-colors flex items-center justify-center gap-2"><i class="fa-solid fa-eraser"></i> Limpar</button></div>
        </div>`;
    },

    transactionList: (list, state) => {
        const selected = state?.selectedTransactions || [];
        const allVisibleSelected = list.length > 0 && list.every(t => selected.includes(t.id.toString()));

        if (!list.length) {
            return `
            <div class="text-center py-20 px-6 bg-surface flex flex-col items-center justify-center">
                <div class="w-24 h-24 bg-bg text-brand-soft border border-border rounded-full flex items-center justify-center text-4xl mb-6 shadow-inner">
                    <i class="fa-solid fa-file-invoice-dollar"></i>
                </div>
                <h4 class="font-bold text-text-primary text-xl mb-2 font-primary">Nenhuma transação encontrada</h4>
                <p class="text-sm text-text-secondary mb-8 max-w-sm">Os filtros aplicados não retornaram resultados ou você não registrou movimentações.</p>
                <button data-action="openModal" data-modal="modal-transacao" data-type="despesa" class="bg-brand-deep hover:bg-brand-dark text-white px-8 py-3 rounded-[12px] font-bold shadow-soft transition-all hover:-translate-y-0.5">Fazer Lançamento</button>
            </div>`;
        }
        
        return `
            <div class="flex justify-between items-center mb-6">
                <div class="flex items-center gap-3">
                    <input type="checkbox" data-change="toggleSelectAllTx" ${allVisibleSelected ? 'checked' : ''} class="w-4 h-4 text-brand-medium bg-surface border-border rounded cursor-pointer">
                    <h4 class="font-bold text-text-primary font-primary">Histórico Completo</h4>
                </div>
                ${selected.length > 0 ? `
                <button data-action="deleteSelectedTx" class="text-xs text-danger px-4 py-2 font-bold hover:bg-bg rounded-[12px] transition-colors flex items-center gap-2 border border-border">
                    <i class="fa-solid fa-trash-can"></i> Apagar Selecionados (${selected.length})
                </button>
                ` : ''}
            </div>
            <div class="space-y-0">
                ${list.map(t => {
                    const isRec = t.tipo === 'receita';
                    const signal = isRec ? '+' : '-'; const color = isRec ? 'text-success' : 'text-danger';
                    
                    let dataFormatada = 'Hoje';
                    if (t.data) {
                        const parsed = new Date(t.data + 'T12:00:00');
                        dataFormatada = isNaN(parsed.getTime()) ? 'Data Inválida' : parsed.toLocaleDateString('pt-BR');
                    }
                    
                    const contatoStr = t.contatoId && db.contatos ? db.contatos.find(c => c.id === t.contatoId) : null;
                    const contatoBadge = contatoStr ? `<span class="text-[10px] px-2 py-0.5 rounded bg-bg border border-border text-text-secondary font-bold tracking-wider flex items-center gap-1"><i class="fa-regular fa-address-book"></i> ${Utils.escapeHTML(contatoStr.nome)}</span>` : '';
                    
                    const txId = t.codigoRef || `TX-${t.id.toString(36).substring(0,6).toUpperCase()}`;
                    const badgeRecorrente = t.recorrente && !t.isCartao ? `<span class="text-[10px] text-reserve bg-bg border border-border px-1.5 py-0.5 rounded font-bold flex items-center gap-1"><i class="fa-solid fa-repeat"></i> Fixa ${t.parcelaAtual ? `${t.parcelaAtual}/${t.totalParcelas}` : ''}</span>` : '';
                    const isSelected = selected.includes(t.id.toString());
                    
                    const catObj = Components._getCategoryConfig(t.categoria);

                    return `
                    <div data-key="${t.id}" class="flex items-center justify-between p-4 hover:bg-bg rounded-[16px] transition-all group border-b border-border last:border-0 ${isSelected ? 'bg-bg' : ''}">
                        <div class="flex items-center gap-4">
                            <input type="checkbox" data-change="toggleSelectTx" value="${t.id}" ${isSelected ? 'checked' : ''} class="w-4 h-4 text-brand-medium bg-surface border-border rounded cursor-pointer">
                            <div class="w-10 h-10 rounded-[12px] flex items-center justify-center shadow-sm text-white border border-border" style="background-color: ${catObj.cor}">
                                <i class="fa-solid ${catObj.icone}"></i>
                            </div>
                            <div>
                                <div class="flex items-center gap-2 mb-1">
                                    <p class="font-bold text-text-primary text-sm tracking-tight font-primary">${Utils.escapeHTML(t.desc)}</p>
                                    <span class="text-[9px] font-mono text-text-secondary bg-bg border border-border px-1.5 py-0.5 rounded" title="ID de Registro">#${txId}</span>
                                </div>
                                <div class="flex flex-wrap items-center gap-2 mt-1.5">
                                    <span class="text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider text-white" style="background-color: ${catObj.cor}99">${Utils.escapeHTML(t.categoria)}</span>
                                    <span class="text-[10px] text-text-secondary flex items-center gap-1"><i class="fa-regular fa-calendar"></i> ${dataFormatada}</span>
                                    ${t.isCartao ? `<span class="text-[10px] text-credit bg-bg border border-border px-1.5 py-0.5 rounded flex items-center gap-1 font-bold"><i class="fa-regular fa-credit-card"></i> Cartão (Parc. ${t.parcelaAtual}/${t.totalParcelas})</span>` : ''}
                                    ${!t.isCartao && t.formaPagamento && t.formaPagamento !== 'Não informada' ? `<span class="text-[10px] text-text-secondary border border-border px-1.5 py-0.5 rounded flex items-center gap-1"><i class="fa-solid fa-money-check"></i> ${Utils.escapeHTML(t.formaPagamento)}</span>` : ''}
                                    ${badgeRecorrente}
                                    ${contatoBadge}
                                </div>
                            </div>
                        </div>
                        <div class="text-right flex flex-col items-end">
                            <span class="block font-bold text-sm ${color} font-mono tracking-tight">${signal} ${Utils.formatMoney(t.valor)}</span>
                            <div class="flex gap-2 mt-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button data-action="openEditModal" data-id="${t.id}" class="text-[10px] text-text-primary hover:text-brand-medium font-bold border border-border bg-surface px-2 py-1 rounded-[8px]"><i class="fa-solid fa-pen mr-1"></i> Editar</button>
                                <button data-action="deleteExpense" data-id="${t.id}" class="text-[10px] text-danger font-bold hover:bg-surface border border-transparent hover:border-border px-2 py-1 rounded-[8px]"><i class="fa-solid fa-trash-can mr-1"></i> Apagar</button>
                            </div>
                        </div>
                    </div>`;
                }).join('')}
            </div>`;
    },

    contasDashboard: (bancos, cartoes, comprasCartao, state) => {
        if(!bancos.length) {
            return `
            <div class="text-center py-16 px-6 bg-surface rounded-[16px] border border-border shadow-soft flex flex-col items-center justify-center">
                <div class="w-20 h-20 bg-bg text-brand-soft border border-border rounded-full flex items-center justify-center text-3xl mb-4 shadow-inner">
                    <i class="fa-solid fa-building-columns"></i>
                </div>
                <h4 class="font-bold text-text-primary text-lg mb-2 font-primary">Nenhuma conta cadastrada</h4>
                <p class="text-sm text-text-secondary mb-6 max-w-sm">Adicione uma conta bancária para começar.</p>
                <button data-action="openModal" data-modal="modal-banco" class="bg-brand-deep hover:bg-brand-dark text-white px-6 py-2.5 rounded-[12px] font-bold shadow-soft transition-all hover:-translate-y-0.5">Criar Conta Bancária</button>
            </div>`;
        }

        return `<div class="grid grid-cols-1 lg:grid-cols-2 gap-8">` + bancos.map(b => {
            const bankCards = cartoes.filter(c => c.bancoId.toString() === b.id.toString());
            const cardsHtml = bankCards.map(c => {
                const gasto = comprasCartao.filter(dc => dc.cartaoId === c.id).reduce((acc, curr) => acc + curr.valor, 0);
                return Components._buildBankCard(c, b, gasto);
            }).join('');

            let headerColor = b.cor && b.cor !== 'var(--c-brand-deep)' ? b.cor : '#1F0F42';
            
            const searchStr = `${b.instituicao || ''} ${b.nome || ''}`.toLowerCase();
            if (searchStr.includes('nubank')) headerColor = '#8A05BE';
            else if (searchStr.includes('itaú') || searchStr.includes('itau')) headerColor = '#EC7000';
            else if (searchStr.includes('inter')) headerColor = '#FF7A00';
            else if (searchStr.includes('santander')) headerColor = '#CC0000';
            else if (searchStr.includes('bradesco')) headerColor = '#CC092F';
            else if (searchStr.includes('brasil') || searchStr.includes('bb')) headerColor = '#003DA5';
            else if (searchStr.includes('c6')) headerColor = '#242424';
            else if (searchStr.includes('caixa')) headerColor = '#005CA9';

            return `
            <div data-key="banco_${b.id}" class="bg-surface rounded-[16px] border border-border shadow-soft overflow-hidden hover:-translate-y-1 transition-transform">
                <div class="p-8 relative" style="background-color: ${headerColor};">
                    <div class="flex justify-between items-start text-white">
                        <div class="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-[12px] flex items-center justify-center text-xl shadow-inner"><i class="fa-solid fa-building-columns"></i></div>
                        <button data-action="delete" data-col="bancos" data-id="${b.id}" class="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors" title="Excluir Conta"><i class="fa-solid fa-trash text-xs"></i></button>
                    </div>
                    <div class="mt-8 text-white relative z-10">
                        <p class="text-xs font-bold opacity-90 uppercase tracking-wider mb-1">${Utils.escapeHTML(b.nome)} ${b.instituicao && b.instituicao !== 'Outro' ? `(${Utils.escapeHTML(b.instituicao)})` : ''}</p>
                        <h3 class="text-3xl font-bold tracking-tight font-mono">${Utils.formatMoney(b.saldo)}</h3>
                        <p class="text-xs opacity-90 mt-1">Saldo em Conta Corrente</p>
                    </div>
                    <div class="absolute -right-10 -bottom-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
                </div>
                <div class="p-6">
                    <div class="flex justify-between items-center mb-2">
                        <h4 class="font-bold text-text-primary text-sm font-primary">Cartões Vinculados</h4>
                        <span class="text-xs font-bold bg-border text-text-secondary px-2 py-0.5 rounded-full">${bankCards.length}</span>
                    </div>
                    ${bankCards.length > 0 ? `<div class="grid grid-cols-1 md:grid-cols-2 gap-4">${cardsHtml}</div>` : '<p class="text-xs text-text-secondary text-center py-6 bg-bg rounded-[16px] border border-dashed border-border mt-4">Nenhum cartão vinculado a esta conta.</p>'}
                </div>
            </div>`;
        }).join('') + `</div>`;
    },

    invoiceDetailsView: (card, despesas, state) => {
        const monthExpenses = despesas.filter(d => { 
            if (d.cartaoId !== card.id) return false; 
            const dataParcela = new Date(d.data + 'T12:00:00'); 
            return dataParcela.getMonth() === state.invoiceMonth && dataParcela.getFullYear() === state.invoiceYear; 
        });
        
        const totalFatura = monthExpenses.reduce((a,b) => a + b.valor, 0);
        const meses = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"]; 
        const mesAtualNome = meses[state.invoiceMonth];
        
        const vencimentoStr = `${card.vencimento.toString().padStart(2, '0')}/${(state.invoiceMonth + 1).toString().padStart(2, '0')}/${state.invoiceYear}`;

        const provisaoMeses = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
        let provisaoHtml = '';
        for(let i=1; i<=6; i++) {
            const nextDate = new Date(state.invoiceYear, state.invoiceMonth + i, 1);
            const pMonth = nextDate.getMonth();
            const pYear = nextDate.getFullYear();
            const pTotal = despesas.filter(d => {
                if(d.cartaoId !== card.id) return false;
                const dp = new Date(d.data + 'T12:00:00');
                return dp.getMonth() === pMonth && dp.getFullYear() === pYear;
            }).reduce((a,b)=>a+b.valor, 0);
            
            if(pTotal > 0) {
                provisaoHtml += `
                <div class="bg-surface border border-border rounded-[12px] p-4 text-center min-w-[90px] shadow-sm">
                    <p class="text-[10px] font-bold text-text-secondary mb-1 uppercase tracking-wider">${provisaoMeses[pMonth]}/${pYear.toString().slice(-2)}</p>
                    <p class="text-sm font-bold text-text-primary font-mono">${Utils.formatMoney(pTotal)}</p>
                </div>`;
            }
        }

        const selected = state?.selectedTransactions || [];
        const allVisibleSelected = monthExpenses.length > 0 && monthExpenses.every(t => selected.includes(t.id.toString()));

        return `
        <div class="p-6 border-b border-border flex justify-between items-start sticky top-0 bg-surface/95 backdrop-blur-sm z-10 rounded-t-[16px]">
            <div class="flex items-center gap-4">
                <div class="w-12 h-12 bg-brand-deep rounded-[12px] text-white flex items-center justify-center shadow-md text-xl"><i class="fa-regular fa-credit-card"></i></div>
                <div>
                    <h3 class="font-bold text-text-primary text-lg leading-tight font-primary">${Utils.escapeHTML(card.nome)}</h3>
                    <p class="text-xs text-text-secondary mt-0.5">Faturas e Provisões</p>
                </div>
            </div>
            <button data-action="closeInvoiceDetails" class="text-text-secondary hover:text-text-primary transition-colors w-8 h-8 flex items-center justify-center rounded-full hover:bg-bg"><i class="fa-solid fa-xmark"></i></button>
        </div>
        
        <div class="p-8">
            <div class="flex items-center justify-center gap-8 mb-8">
                <button data-action="changeMonth" data-type="invoice" data-dir="-1" class="w-8 h-8 rounded-full hover:bg-bg flex items-center justify-center text-text-secondary transition-colors border border-transparent hover:border-border"><i class="fa-solid fa-chevron-left text-sm"></i></button>
                <span class="text-lg font-bold text-text-primary w-48 text-center capitalize font-primary">${mesAtualNome} ${state.invoiceYear}</span>
                <button data-action="changeMonth" data-type="invoice" data-dir="1" class="w-8 h-8 rounded-full hover:bg-bg flex items-center justify-center text-text-secondary transition-colors border border-transparent hover:border-border"><i class="fa-solid fa-chevron-right text-sm"></i></button>
            </div>

            <div class="bg-bg rounded-[16px] p-6 mb-8 border border-border">
                <p class="text-xs font-bold text-text-secondary mb-1 uppercase tracking-wider">Fatura de ${mesAtualNome.toLowerCase()}</p>
                <h2 class="text-4xl font-black text-text-primary tracking-tight font-mono">${Utils.formatMoney(totalFatura)}</h2>
                <p class="text-xs text-text-secondary mt-3">Vencimento: <span class="font-bold text-text-primary font-mono">${vencimentoStr}</span></p>
            </div>

            <div class="space-y-1 mb-10">
                ${monthExpenses.length === 0 ? '<p class="text-center text-text-secondary text-sm py-8 border border-border bg-surface rounded-[16px]">Nenhuma compra registrada nesta fatura.</p>' : 
                  `
                  <div class="flex justify-between items-center mb-2 px-2">
                      <div class="flex items-center gap-2">
                          <input type="checkbox" data-change="toggleSelectAllTx" ${allVisibleSelected ? 'checked' : ''} class="w-4 h-4 text-brand-medium bg-surface border-border rounded cursor-pointer">
                          <span class="text-[10px] font-bold text-text-secondary uppercase tracking-wider">Selecionar Tudo</span>
                      </div>
                      ${selected.length > 0 ? `
                      <button data-action="deleteSelectedTx" class="text-[10px] text-danger border border-border px-3 py-1.5 rounded font-bold hover:bg-bg transition-colors flex items-center gap-1">
                          <i class="fa-solid fa-trash-can"></i> Apagar (${selected.length})
                      </button>
                      ` : ''}
                  </div>
                  ` +
                  monthExpenses.map(item => {
                      const txId = item.codigoRef || `TX-${item.id.toString(36).substring(0,6).toUpperCase()}`;
                      const isSelected = selected.includes(item.id.toString());
                      
                      return `
                      <div data-key="${item.id}" class="flex justify-between items-center py-4 border-b border-border last:border-0 group hover:bg-bg px-2 rounded-[12px] transition-colors ${isSelected ? 'bg-bg' : ''}">
                          <div class="flex items-center gap-3">
                              <input type="checkbox" data-change="toggleSelectTx" value="${item.id}" ${isSelected ? 'checked' : ''} class="w-4 h-4 text-brand-medium bg-surface border-border rounded cursor-pointer">
                              <div>
                                  <div class="flex items-center gap-2">
                                      <p class="font-bold text-text-primary text-sm font-primary">${Utils.escapeHTML(item.desc)}</p>
                                      <span class="text-[9px] font-mono text-text-secondary bg-surface border border-border px-1 rounded" title="ID de Registro">#${txId}</span>
                                  </div>
                                  <p class="text-[10px] text-text-secondary mt-1 uppercase tracking-wider font-bold">Parcela ${item.parcelaAtual}/${item.totalParcelas}</p>
                              </div>
                          </div>
                          <div class="text-right flex flex-col items-end">
                              <p class="font-bold text-text-primary text-sm font-mono">${Utils.formatMoney(item.valor)}</p>
                              <div class="flex gap-2 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button data-action="openEditModal" data-id="${item.id}" class="text-[10px] text-text-primary hover:text-brand-medium font-medium"><i class="fa-solid fa-pen mr-1"></i> Editar</button>
                                  <span class="text-border">|</span>
                                  <button data-action="deleteExpense" data-id="${item.id}" class="text-[10px] text-danger font-medium"><i class="fa-solid fa-trash-can mr-1"></i> Apagar</button>
                              </div>
                          </div>
                      </div>
                      `;
                  }).join('')
                }
            </div>

            ${provisaoHtml ? `
            <div>
                <h4 class="font-bold text-text-primary text-sm mb-4 font-primary">Provisão de Faturas Seguintes</h4>
                <div class="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
                    ${provisaoHtml}
                </div>
            </div>
            ` : ''}
        </div>
        `;
    },

    agendamentosPage: (db, state) => {
        const hoje = new Date();
        const dataInicioMes = new Date(state.budgetYear, state.budgetMonth, 1);
        const dataFimMes = new Date(state.budgetYear, state.budgetMonth + 1, 0, 23, 59, 59);

        const contasFiltradas = db.agendamentos.filter(a => {
            const dataVenc = new Date(a.dataVencimento + 'T12:00:00');
            return dataVenc >= dataInicioMes && dataVenc <= dataFimMes;
        }).sort((a, b) => new Date(a.dataVencimento) - new Date(b.dataVencimento));

        let totalPendente = 0;
        let totalPago = 0;
        let totalVencido = 0;

        contasFiltradas.forEach(a => {
            const v = new Date(a.dataVencimento + 'T12:00:00');
            if (a.status === 'pago') {
                totalPago += a.valor;
            } else if (a.status === 'pendente' && v < hoje && v.getDate() !== hoje.getDate()) {
                totalVencido += a.valor;
            } else {
                totalPendente += a.valor;
            }
        });

        const mesesStr = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
        const mesAtualNome = mesesStr[state.budgetMonth];

        const getCategoryInfo = (catName) => {
            if (catName === 'Fatura Cartão') return { icone: 'fa-credit-card', cor: '#8b5cf6' };
            return Components._getCategoryConfig(catName);
        };

        const listHtml = contasFiltradas.length === 0 ? `
            <div class="p-8 text-center text-text-secondary border-t border-border">
                <i class="fa-solid fa-receipt text-4xl mb-3 opacity-30 block"></i>
                <p>Nenhuma conta para este mês</p>
            </div>
        ` : contasFiltradas.map(conta => {
            const catObj = getCategoryInfo(conta.categoria);
            const dataVenc = new Date(conta.dataVencimento + 'T12:00:00');
            const isOverdue = conta.status === 'pendente' && dataVenc < hoje && dataVenc.getDate() !== hoje.getDate();
            
            let badgeClass = 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
            let badgeText = 'Pendente';
            
            if (conta.status === 'pago') {
                badgeClass = 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400';
                badgeText = 'Paga';
            } else if (isOverdue) {
                badgeClass = 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400';
                badgeText = 'Vencida';
            }

            return `
            <div data-key="${conta.id}" class="p-4 flex items-center gap-4 hover:bg-bg transition-colors border-t border-border first:border-0 group">
                <div class="w-10 h-10 rounded-xl flex items-center justify-center border border-border" style="background-color: ${catObj.cor}20">
                    <i class="fa-solid ${catObj.icone}" style="color: ${catObj.cor}"></i>
                </div>
                <div class="flex-1 min-w-0">
                    <p class="font-medium text-text-primary truncate font-primary">${Utils.escapeHTML(conta.desc)}</p>
                    <p class="text-sm text-text-secondary">Vence a ${dataVenc.toLocaleDateString('pt-BR')}</p>
                </div>
                <div class="text-right">
                    <p class="font-bold text-text-primary font-mono">${Utils.formatMoney(conta.valor)}</p>
                    <span class="inline-block mt-1 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-md ${badgeClass}">
                        ${badgeText}
                    </span>
                </div>
                <div class="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    ${conta.status !== 'pago' ? `
                    <button onclick="App.markAgendamentoPaid('${conta.id}')" class="w-8 h-8 rounded-lg flex items-center justify-center text-success border border-border hover:bg-success/10 transition-colors" title="Marcar como Paga">
                        <i class="fa-solid fa-check"></i>
                    </button>
                    ` : ''}
                    ${conta.categoria !== 'Fatura Cartão' ? `
                    <button data-action="delete" data-col="agendamentos" data-id="${conta.id}" class="w-8 h-8 rounded-lg flex items-center justify-center text-danger border border-transparent hover:border-border hover:bg-danger/10 transition-colors" title="Excluir">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                    ` : ''}
                </div>
            </div>`;
        }).join('');

        return `
        <div class="flex items-center justify-center gap-8 mb-8">
            <button data-action="changeMonth" data-type="budget" data-dir="-1" class="w-8 h-8 rounded-full hover:bg-bg flex items-center justify-center text-text-secondary transition-colors border border-transparent hover:border-border"><i class="fa-solid fa-chevron-left text-sm"></i></button>
            <span class="text-lg font-bold text-text-primary w-48 text-center capitalize font-primary">${mesAtualNome} de ${state.budgetYear}</span>
            <button data-action="changeMonth" data-type="budget" data-dir="1" class="w-8 h-8 rounded-full hover:bg-bg flex items-center justify-center text-text-secondary transition-colors border border-transparent hover:border-border"><i class="fa-solid fa-chevron-right text-sm"></i></button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div class="bg-amber-50 dark:bg-amber-900/10 rounded-[16px] p-5 border border-amber-100 dark:border-amber-900/30">
                <div class="flex items-center gap-2 text-amber-600 dark:text-amber-500 mb-2">
                    <i class="fa-regular fa-clock"></i>
                    <span class="text-sm font-bold uppercase tracking-wider">Pendentes</span>
                </div>
                <p class="text-2xl font-bold text-amber-700 dark:text-amber-400 font-mono">${Utils.formatMoney(totalPendente)}</p>
            </div>
            <div class="bg-emerald-50 dark:bg-emerald-900/10 rounded-[16px] p-5 border border-emerald-100 dark:border-emerald-900/30">
                <div class="flex items-center gap-2 text-emerald-600 dark:text-emerald-500 mb-2">
                    <i class="fa-solid fa-check"></i>
                    <span class="text-sm font-bold uppercase tracking-wider">Pagas</span>
                </div>
                <p class="text-2xl font-bold text-emerald-700 dark:text-emerald-400 font-mono">${Utils.formatMoney(totalPago)}</p>
            </div>
            <div class="bg-rose-50 dark:bg-rose-900/10 rounded-[16px] p-5 border border-rose-100 dark:border-rose-900/30">
                <div class="flex items-center gap-2 text-rose-600 dark:text-rose-500 mb-2">
                    <i class="fa-solid fa-circle-exclamation"></i>
                    <span class="text-sm font-bold uppercase tracking-wider">Vencidas</span>
                </div>
                <p class="text-2xl font-bold text-rose-700 dark:text-rose-400 font-mono">${Utils.formatMoney(totalVencido)}</p>
            </div>
        </div>

        <div class="bg-surface rounded-[16px] border border-border shadow-soft overflow-hidden">
            <div class="p-5 border-b border-border">
                <h3 class="font-bold text-text-primary font-primary">Contas do Mês</h3>
            </div>
            <div class="divide-y divide-border">
                ${listHtml}
            </div>
        </div>
        `;
    },

    goalsPage: (metas, transacoes) => {
        const hoje = new Date(); 
        const tresMesesAtras = new Date(); 
        tresMesesAtras.setMonth(hoje.getMonth() - 3);
        const transacoesRecentes = transacoes.filter(t => t.id >= tresMesesAtras.getTime()); 
        const receitas = transacoesRecentes.filter(t => t.tipo === 'receita').reduce((a,b) => a+b.valor, 0); 
        const despesas = transacoesRecentes.filter(t => t.tipo === 'despesa').reduce((a,b) => a+b.valor, 0);
        const mediaPoupanca = (receitas - despesas) / 3; 
        const capacidadeFormatada = mediaPoupanca > 0 ? Utils.formatMoney(mediaPoupanca) : "R$ 0,00";

        const emptyState = `
            <div class="text-center py-16 px-6 bg-surface rounded-[16px] border border-border shadow-soft flex flex-col items-center justify-center col-span-1 md:col-span-2">
                <div class="w-20 h-20 bg-bg text-investment rounded-full flex items-center justify-center text-3xl mb-4 shadow-inner border border-border">
                    <i class="fa-solid fa-bullseye"></i>
                </div>
                <h4 class="font-bold text-text-primary text-lg mb-2 font-primary">Sem metas definidas</h4>
                <p class="text-sm text-text-secondary mb-6 max-w-sm">Criar metas ajuda a dar propósito às suas economias.</p>
                <button data-action="openModal" data-modal="modal-meta" class="bg-brand-deep hover:bg-brand-dark text-white px-6 py-2.5 rounded-[12px] font-bold shadow-soft transition-all hover:-translate-y-0.5">Criar Nova Meta</button>
            </div>
        `;

        const metasHtml = metas.length === 0 ? emptyState : metas.map(m => Components._buildGoalCard(m, hoje)).join('');

        return `
            <div class="rounded-[16px] p-8 mb-10 shadow-soft text-white relative overflow-hidden" style="background: linear-gradient(135deg, var(--c-brand-deep) 0%, var(--c-brand-dark) 100%);"><div class="relative z-10"><div class="flex items-center gap-3 mb-2"><div class="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center backdrop-blur-sm"><i class="fa-solid fa-wallet"></i></div><span class="font-bold text-sm opacity-90 tracking-wide font-primary">Capacidade de Poupança</span></div><h3 class="text-4xl font-bold mb-1 font-mono">${capacidadeFormatada}</h3><p class="text-sm opacity-80">média mensal calculada dos últimos 3 meses</p></div><div class="absolute -right-10 -bottom-20 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div></div>
            <h3 class="font-bold text-text-primary text-lg mb-6 tracking-tight font-primary">Metas Ativas</h3><div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-8">${metasHtml}</div>`;
    },

    budgetView: (orcamentos, transacoes, state) => {
        const meses = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
        const mesAtualNome = meses[state.budgetMonth]; 
        const gastosPorCat = {}; 
        let totalGastoMes = 0;
        
        const transacoesMes = Database.getTransacoesPorMes(state.budgetYear, state.budgetMonth);
        transacoesMes.filter(t => t.tipo === 'despesa').forEach(t => { 
            if(!gastosPorCat[t.categoria]) gastosPorCat[t.categoria] = 0; 
            gastosPorCat[t.categoria] += t.valor; 
            totalGastoMes += t.valor; 
        });
        
        const totalOrcado = orcamentos.reduce((a, b) => a + b.limite, 0); 
        const disponivelGeral = totalOrcado - totalGastoMes;

        const listHTML = orcamentos.map(o => {
            const gasto = gastosPorCat[o.categoria] || 0; 
            return Components._buildBudgetCard(o, gasto);
        }).join('');

        const emptyState = `
            <div class="text-center py-16 px-6 bg-surface rounded-[16px] border border-border shadow-soft flex flex-col items-center justify-center">
                <div class="w-20 h-20 bg-bg text-brand-soft border border-border rounded-full flex items-center justify-center text-3xl mb-4 shadow-inner">
                    <i class="fa-solid fa-chart-pie"></i>
                </div>
                <h4 class="font-bold text-text-primary text-lg mb-2 font-primary">Sem limites definidos</h4>
                <p class="text-sm text-text-secondary mb-6 max-w-sm">Estabelecer orçamentos ajuda a manter o controle.</p>
                <button data-action="openModal" data-modal="modal-orcamento" class="bg-brand-deep hover:bg-brand-dark text-white px-6 py-2.5 rounded-[12px] font-bold shadow-soft transition-all hover:-translate-y-0.5">Definir Orçamento</button>
            </div>
        `;

        return `
        <div class="flex items-center justify-center gap-8 mb-10"><button data-action="changeMonth" data-type="budget" data-dir="-1" class="w-8 h-8 rounded-full hover:bg-bg border border-border flex items-center justify-center text-text-secondary transition-colors"><i class="fa-solid fa-chevron-left"></i></button><span class="text-lg font-bold text-text-primary min-w-[180px] text-center capitalize font-primary">${mesAtualNome} de ${state.budgetYear}</span><button data-action="changeMonth" data-type="budget" data-dir="1" class="w-8 h-8 rounded-full hover:bg-bg border border-border flex items-center justify-center text-text-secondary transition-colors"><i class="fa-solid fa-chevron-right"></i></button></div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10"><div class="bg-surface p-6 rounded-[16px] border border-border shadow-soft hover:-translate-y-1 transition-transform"><p class="text-xs font-bold text-text-secondary uppercase mb-2">Orçamento Total</p><h3 class="text-2xl font-bold text-text-primary font-mono">${Utils.formatMoney(totalOrcado)}</h3></div><div class="bg-surface p-6 rounded-[16px] border border-border shadow-soft hover:-translate-y-1 transition-transform"><p class="text-xs font-bold text-text-secondary uppercase mb-2">Total Gasto</p><h3 class="text-2xl font-bold text-text-primary font-mono">${Utils.formatMoney(totalGastoMes)}</h3></div><div class="bg-surface p-6 rounded-[16px] border border-border shadow-soft hover:-translate-y-1 transition-transform"><p class="text-xs font-bold text-text-secondary uppercase mb-2">Disponível</p><h3 class="text-2xl font-bold text-text-primary font-mono">${Utils.formatMoney(disponivelGeral)}</h3></div></div>
        <div>${orcamentos.length > 0 ? listHTML : emptyState}</div>`;
    }, 

    settingsPage: (db) => {
        return `
        <div class="grid grid-cols-1 gap-8 mb-8">
            <div class="bg-surface p-6 rounded-[16px] border border-border shadow-soft">
                <h3 class="font-bold text-text-primary text-lg mb-4 font-primary">Meu Perfil</h3>
                <form data-submit="usuario" class="flex flex-col gap-4 max-w-xl">
                    <div class="flex gap-4 items-center mb-2">
                        <img src="${db.usuario?.fotoUrl || 'assets/perfil.png'}" id="preview-foto-perfil" class="w-16 h-16 rounded-full object-cover border-2 border-border shadow-sm">
                        <div>
                            <input type="file" id="input-foto-perfil" accept="image/*" class="hidden" data-change="processarFotoPerfil">
                            <button type="button" onclick="document.getElementById('input-foto-perfil').click()" class="bg-bg text-text-primary px-4 py-2 rounded-[12px] text-xs font-bold hover:bg-border transition-colors border border-border shadow-sm"><i class="fa-solid fa-camera mr-2"></i>Alterar Foto</button>
                            <p class="text-[10px] text-text-secondary mt-2">Formatos: JPG, PNG. Máx: 2MB.</p>
                        </div>
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-text-secondary mb-1 uppercase tracking-wider">Nome de Exibição</label>
                        <input type="text" id="input-usuario-nome" value="${Utils.escapeHTML(db.usuario?.nome || 'Usuário')}" required class="w-full p-3 bg-surface text-text-primary border border-border rounded-[12px] text-sm focus:outline-none focus:border-brand-medium transition-colors">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-text-secondary mb-1 uppercase tracking-wider">Subtítulo / Cargo</label>
                        <input type="text" id="input-usuario-subtitulo" value="${Utils.escapeHTML(db.usuario?.subtitulo || '')}" class="w-full p-3 bg-surface text-text-primary border border-border rounded-[12px] text-sm focus:outline-none focus:border-brand-medium transition-colors">
                    </div>
                    
                    <div class="mt-4 border-t border-border pt-4">
                        <h4 class="text-sm font-bold text-text-primary mb-3">Dados para Mentoria (Anora)</h4>
                        <div class="space-y-4">
                            <div>
                                <label class="block text-xs font-bold text-text-secondary mb-1 uppercase tracking-wider">Objetivo Principal</label>
                                <input type="text" id="input-usuario-objetivoPrincipal" value="${Utils.escapeHTML(db.usuario?.objetivoPrincipal || '')}" placeholder="Ex: Viajar, Fundo de Reserva..." class="w-full p-3 bg-surface text-text-primary border border-border rounded-[12px] text-sm focus:outline-none focus:border-brand-medium transition-colors">
                            </div>
                            <div class="grid grid-cols-2 gap-4">
                                <div>
                                    <label class="block text-xs font-bold text-text-secondary mb-1 uppercase tracking-wider">Renda Mensal Média (R$)</label>
                                    <input type="number" step="0.01" id="input-usuario-rendaMensalMedia" value="${db.usuario?.rendaMensalMedia || ''}" placeholder="0.00" class="w-full p-3 bg-surface text-text-primary border border-border rounded-[12px] text-sm focus:outline-none focus:border-brand-medium transition-colors font-mono">
                                </div>
                                <div>
                                    <label class="block text-xs font-bold text-text-secondary mb-1 uppercase tracking-wider">Limite Cartão Global (R$)</label>
                                    <input type="number" step="0.01" id="input-usuario-limiteCartaoGlobal" value="${db.usuario?.limiteCartaoGlobal || ''}" placeholder="0.00" class="w-full p-3 bg-surface text-text-primary border border-border rounded-[12px] text-sm focus:outline-none focus:border-brand-medium transition-colors font-mono">
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <button type="submit" class="w-full bg-brand-medium text-white px-5 py-3 mt-2 rounded-[12px] font-bold text-sm hover:bg-brand-dark transition-colors shadow-soft hover:-translate-y-0.5"><i class="fa-solid fa-floppy-disk mr-2"></i> Salvar Perfil</button>
                </form>
            </div>

            <div class="bg-surface p-6 rounded-[16px] border border-border shadow-soft h-fit">
                <h3 class="font-bold text-text-primary text-lg mb-4 font-primary">Sobre o Sistema</h3>
                <div class="space-y-4">
                    <div class="flex items-center gap-4 p-4 bg-bg rounded-[12px] border border-border hover:-translate-y-0.5 transition-transform">
                        <div class="w-12 h-12 bg-surface rounded-[12px] flex items-center justify-center text-text-primary shadow-sm text-xl border border-border"><i class="fa-solid fa-shield-halved"></i></div>
                        <div>
                            <h4 class="font-bold text-text-primary">Offline-First Funcional</h4>
                            <p class="text-xs text-text-secondary mt-1">Os seus dados ficam salvos apenas neste navegador, garantindo total privacidade e velocidade.</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>`;
    },

    reportsPage: (database, state) => {
        const h = new Date();
        const firstDay = `01/${h.getMonth() < 9 ? '0'+(h.getMonth()+1) : h.getMonth()+1}`;
        const lastDay = new Date(h.getFullYear(), h.getMonth() + 1, 0).getDate();
        const lastDayStr = `${lastDay}/${h.getMonth() < 9 ? '0'+(h.getMonth()+1) : h.getMonth()+1}/${h.getFullYear()}`;
        
        let contentHtml = '';
        if (state.reportTab === 'fluxo') contentHtml = Components.reportFluxo(database);
        else if (state.reportTab === 'compare') contentHtml = Components.reportComparativo(database, state);
        else if (state.reportTab === 'cartoes') contentHtml = Components.reportCartoesVisual(database, state);
        else if (state.reportTab === 'patrimonio') contentHtml = Components.reportPatrimonio(database, state);

        return `
            <div class="flex gap-2 mb-8 bg-surface p-2 rounded-[16px] w-fit shadow-soft border border-border overflow-x-auto max-w-full">
                <button data-action="setReportTab" data-payload="fluxo" class="px-5 py-2.5 rounded-[12px] text-sm font-bold flex items-center gap-2 transition-all whitespace-nowrap ${state.reportTab === 'fluxo' ? 'bg-brand-deep text-white' : 'text-text-secondary hover:bg-bg'}">
                    <i class="fa-solid fa-arrow-trend-up"></i> Fluxo de Caixa
                </button>
                <button data-action="setReportTab" data-payload="compare" class="px-5 py-2.5 rounded-[12px] text-sm font-bold flex items-center gap-2 transition-all whitespace-nowrap ${state.reportTab === 'compare' ? 'bg-brand-deep text-white' : 'text-text-secondary hover:bg-bg'}">
                    <i class="fa-solid fa-chart-simple"></i> Comparativo
                </button>
                <button data-action="setReportTab" data-payload="cartoes" class="px-5 py-2.5 rounded-[12px] text-sm font-bold flex items-center gap-2 transition-all whitespace-nowrap ${state.reportTab === 'cartoes' ? 'bg-brand-deep text-white' : 'text-text-secondary hover:bg-bg'}">
                    <i class="fa-regular fa-credit-card"></i> Cartões
                </button>
                <button data-action="setReportTab" data-payload="patrimonio" class="px-5 py-2.5 rounded-[12px] text-sm font-bold flex items-center gap-2 transition-all whitespace-nowrap ${state.reportTab === 'patrimonio' ? 'bg-brand-deep text-white' : 'text-text-secondary hover:bg-bg'}">
                    <i class="fa-solid fa-briefcase"></i> Patrimônio
                </button>
            </div>

            <div id="relatorio-export" class="animate-fadeIn pb-4">
                ${contentHtml}
            </div>
        `;
    },

    reportFluxo: (db) => {
        const hoje = new Date();
        const trMes = Database.getTransacoesPorMes(hoje.getFullYear(), hoje.getMonth());
        
        const entradas = trMes.filter(t => t.tipo === 'receita').reduce((a,b)=>a+b.valor,0);
        const saidas = trMes.filter(t => t.tipo === 'despesa').reduce((a,b)=>a+b.valor,0);
        const liquido = entradas - saidas;

        const diasMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate();
        let tableRows = '';
        let acum = db.bancos.reduce((a,b)=>a+b.saldo,0); 
        
        for(let i=1; i<=diasMes; i++){
            const tDia = trMes.filter(t => new Date(t.data || t.id).getDate() === i);
            const rec = tDia.filter(t => t.tipo === 'receita').reduce((a,b)=>a+b.valor,0);
            const des = tDia.filter(t => t.tipo === 'despesa').reduce((a,b)=>a+b.valor,0);
            acum += (rec - des);
            
            if(rec > 0 || des > 0) {
                tableRows += `
                <div class="flex items-center justify-between p-4 border-b border-border hover:bg-bg transition-colors">
                    <div class="w-1/4 text-sm text-text-secondary">${i} de ${["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"][hoje.getMonth()]}</div>
                    <div class="w-1/4 text-sm font-bold text-success text-center font-mono">${rec > 0 ? '+ '+Utils.formatMoney(rec) : '-'}</div>
                    <div class="w-1/4 text-sm font-bold text-danger text-center font-mono">${des > 0 ? '- '+Utils.formatMoney(des) : '-'}</div>
                    <div class="w-1/4 text-sm font-bold text-text-primary text-right font-mono">${Utils.formatMoney(acum)}</div>
                </div>`;
            }
        }

        return `
            <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div class="bg-surface border border-border p-6 rounded-[16px] shadow-soft hover:-translate-y-1 transition-transform">
                    <p class="text-xs font-bold text-text-secondary flex items-center gap-2 mb-2 tracking-wider uppercase"><i class="fa-solid fa-arrow-trend-up text-success"></i> Entradas</p>
                    <h3 class="text-2xl font-bold text-text-primary font-mono">${Utils.formatMoney(entradas)}</h3>
                </div>
                <div class="bg-surface border border-border p-6 rounded-[16px] shadow-soft hover:-translate-y-1 transition-transform">
                    <p class="text-xs font-bold text-text-secondary flex items-center gap-2 mb-2 tracking-wider uppercase"><i class="fa-solid fa-arrow-trend-down text-danger"></i> Saídas</p>
                    <h3 class="text-2xl font-bold text-text-primary font-mono">${Utils.formatMoney(saidas)}</h3>
                </div>
                <div class="bg-surface border border-border p-6 rounded-[16px] shadow-soft hover:-translate-y-1 transition-transform">
                    <p class="text-xs font-bold text-text-secondary flex items-center gap-2 mb-2 tracking-wider uppercase"><i class="fa-solid fa-arrow-right-arrow-left text-reserve"></i> Fluxo Líquido</p>
                    <h3 class="text-2xl font-bold text-text-primary font-mono">${Utils.formatMoney(liquido)}</h3>
                </div>
            </div>
            
            <div class="bg-surface p-6 rounded-[16px] border border-border shadow-soft mb-6">
                <h4 class="font-bold text-text-primary text-sm mb-4 font-primary">Evolução do Saldo</h4>
                <div class="relative h-[300px] w-full"><canvas id="reportsFluxoChart"></canvas></div>
            </div>

            <div class="bg-surface p-6 rounded-[16px] border border-border shadow-soft">
                <h4 class="font-bold text-text-primary text-sm mb-4 font-primary">Movimentação Diária</h4>
                <div class="flex text-xs font-bold text-text-secondary uppercase tracking-wider pb-3 border-b border-border px-4">
                    <div class="w-1/4">Data</div><div class="w-1/4 text-center">Entradas</div><div class="w-1/4 text-center">Saídas</div><div class="w-1/4 text-right">Saldo Acumulado</div>
                </div>
                <div class="overflow-y-auto max-h-[400px]">
                    ${tableRows || '<div class="text-center py-10 text-text-secondary text-sm">Nenhuma movimentação neste período.</div>'}
                </div>
            </div>
        `;
    },

    reportComparativo: (db, state) => {
        const period = state.reportPeriod || 6;
        const monthNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
        const today = new Date();
        let totalRec = 0; let totalDes = 0;
        let tableRows = '';

        for (let i = period - 1; i >= 0; i--) {
            const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
            const tr = Database.getTransacoesPorMes(d.getFullYear(), d.getMonth());
            const rec = tr.filter(t => t.tipo === 'receita').reduce((a, b) => a + b.valor, 0);
            const des = tr.filter(t => t.tipo === 'despesa').reduce((a, b) => a + b.valor, 0);
            totalRec += rec; totalDes += des;
            
            const saldo = rec - des;
            const poup = rec > 0 ? (saldo / rec) * 100 : 0;

            tableRows += `
                <div class="flex items-center justify-between p-4 border-b border-border hover:bg-bg transition-colors">
                    <div class="w-1/5 text-sm font-bold text-text-primary">${monthNames[d.getMonth()]} de ${d.getFullYear()}</div>
                    <div class="w-1/5 text-sm font-bold text-success text-center font-mono">${Utils.formatMoney(rec)}</div>
                    <div class="w-1/5 text-sm font-bold text-danger text-center font-mono">${Utils.formatMoney(des)}</div>
                    <div class="w-1/5 text-sm font-bold text-reserve text-center font-mono">${Utils.formatMoney(saldo)}</div>
                    <div class="w-1/5 text-sm font-bold text-text-secondary text-right font-mono">${poup.toFixed(1)}%</div>
                </div>`;
        }

        return `
            <div class="flex gap-4 mb-6">
                <select data-change="setReportPeriod" class="p-2 border border-border rounded-[12px] text-sm bg-surface shadow-sm text-text-primary focus:outline-none focus:border-brand-medium">
                    <option value="3" ${period === 3 ? 'selected' : ''}>Últimos 3 meses</option>
                    <option value="6" ${period === 6 ? 'selected' : ''}>Últimos 6 meses</option>
                    <option value="12" ${period === 12 ? 'selected' : ''}>Últimos 12 meses</option>
                </select>
                <select class="p-2 border border-border rounded-[12px] text-sm bg-surface shadow-sm text-text-primary focus:outline-none"><option>Gráfico Barras</option></select>
            </div>
            
            <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div class="bg-surface border border-border p-6 rounded-[16px] shadow-soft relative hover:-translate-y-1 transition-transform">
                    <p class="text-xs text-text-secondary mb-2 font-bold uppercase tracking-wider">Média de Receitas</p>
                    <h3 class="text-2xl font-bold text-success font-mono">${Utils.formatMoney(totalRec/period)}</h3>
                    <p class="text-[10px] text-text-secondary mt-1">por mês</p>
                </div>
                <div class="bg-surface border border-border p-6 rounded-[16px] shadow-soft relative hover:-translate-y-1 transition-transform">
                    <p class="text-xs text-text-secondary mb-2 font-bold uppercase tracking-wider">Média de Despesas</p>
                    <h3 class="text-2xl font-bold text-danger font-mono">${Utils.formatMoney(totalDes/period)}</h3>
                    <p class="text-[10px] text-text-secondary mt-1">por mês</p>
                </div>
                <div class="bg-surface border border-border p-6 rounded-[16px] shadow-soft relative hover:-translate-y-1 transition-transform">
                    <p class="text-xs text-text-secondary mb-2 font-bold uppercase tracking-wider">Saldo Médio</p>
                    <h3 class="text-2xl font-bold text-reserve font-mono">${Utils.formatMoney((totalRec - totalDes)/period)}</h3>
                    <p class="text-[10px] text-text-secondary mt-1">por mês</p>
                </div>
            </div>

            <div class="bg-surface p-6 rounded-[16px] border border-border shadow-soft mb-6">
                <h4 class="font-bold text-text-primary text-sm mb-4 font-primary">Comparativo Mensal</h4>
                <div class="relative h-[300px] w-full"><canvas id="reportsCompChart"></canvas></div>
            </div>

            <div class="bg-surface p-6 rounded-[16px] border border-border shadow-soft">
                <h4 class="font-bold text-text-primary text-sm mb-4 font-primary">Detalhamento por Mês</h4>
                <div class="flex text-xs font-bold text-text-secondary uppercase tracking-wider pb-3 border-b border-border px-4">
                    <div class="w-1/5">Mês</div><div class="w-1/5 text-center">Receitas</div><div class="w-1/5 text-center">Despesas</div><div class="w-1/5 text-center">Saldo</div><div class="w-1/5 text-right">Taxa Poupança</div>
                </div>
                <div>${tableRows}</div>
            </div>
        `;
    },

    reportCartoesVisual: (db, state) => {
        const period = state.reportPeriod || 6;
        let totalProx = 0; let ativos = db.cartoes.length;
        const today = new Date();
        
        for (let i = 0; i < period; i++) {
            const d = new Date(today.getFullYear(), today.getMonth() + i, 1);
            const cc = Database.getComprasCartaoPorMes(d.getFullYear(), d.getMonth());
            totalProx += cc.reduce((a,b)=>a+b.valor,0);
        }

        let cartoesList = db.cartoes.map(c => {
            const gasto = db.comprasCartao.filter(dc => dc.cartaoId === c.id).reduce((a,b)=>a+b.valor,0);
            const pct = Math.min((gasto/c.limite)*100, 100);
            return `
            <div class="flex items-center gap-4 py-4 border-b border-border last:border-0">
                <div class="w-10 h-10 rounded-[12px] bg-bg text-credit flex items-center justify-center border border-border"><i class="fa-regular fa-credit-card"></i></div>
                <div class="flex-1">
                    <div class="flex justify-between mb-1"><span class="font-bold text-text-primary">${Utils.escapeHTML(c.nome)}</span><span class="font-bold text-text-primary font-mono">${Utils.formatMoney(gasto)}</span></div>
                    <div class="w-full bg-border h-[6px] rounded-full"><div class="bg-credit h-[6px] rounded-full transition-all duration-1000" style="width: ${Utils.escapeHTML(pct)}%"></div></div>
                </div>
                <div class="text-xs text-text-secondary w-10 text-right font-mono">${pct.toFixed(0)}%</div>
            </div>`;
        }).join('');

        const monthNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
        let tableRows = '';
        for (let i = 0; i < period; i++) {
            const d = new Date(today.getFullYear(), today.getMonth() + i, 1);
            const mTotal = Database.getComprasCartaoPorMes(d.getFullYear(), d.getMonth()).reduce((a,b)=>a+b.valor,0);
            
            if(mTotal > 0 || i === 0){
                tableRows += `
                <div class="flex items-center justify-between p-4 border-b border-border hover:bg-bg">
                    <div class="w-1/3 text-sm font-bold text-text-primary">${monthNames[d.getMonth()]} ${d.getFullYear()}</div>
                    <div class="w-1/3 text-sm text-text-secondary text-center font-mono">${Utils.formatMoney(mTotal)}</div>
                    <div class="w-1/3 text-sm font-bold text-text-primary text-right font-mono">${Utils.formatMoney(mTotal)}</div>
                </div>`;
            }
        }

        return `
            <div class="flex gap-4 mb-6">
                <select class="p-2 border border-border rounded-[12px] text-sm bg-surface shadow-sm text-text-primary focus:outline-none"><option>Todos os cartões</option></select>
                <select data-change="setReportPeriod" class="p-2 border border-border rounded-[12px] text-sm bg-surface shadow-sm text-text-primary focus:outline-none focus:border-brand-medium">
                    <option value="3" ${period === 3 ? 'selected' : ''}>Próximos 3 meses</option>
                    <option value="6" ${period === 6 ? 'selected' : ''}>Próximos 6 meses</option>
                    <option value="12" ${period === 12 ? 'selected' : ''}>Próximos 12 meses</option>
                </select>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div class="bg-surface border border-border p-6 rounded-[16px] shadow-soft hover:-translate-y-1 transition-transform">
                    <p class="text-xs text-text-secondary mb-2 font-bold uppercase tracking-wider">Total Provisionado</p>
                    <h3 class="text-2xl font-bold text-text-primary font-mono">${Utils.formatMoney(totalProx)}</h3>
                    <p class="text-[10px] text-text-secondary mt-1">próximos ${period} meses</p>
                </div>
                <div class="bg-surface border border-border p-6 rounded-[16px] shadow-soft hover:-translate-y-1 transition-transform">
                    <p class="text-xs text-text-secondary mb-2 font-bold uppercase tracking-wider">Média Mensal</p>
                    <h3 class="text-2xl font-bold text-text-primary font-mono">${Utils.formatMoney(totalProx/period)}</h3>
                </div>
                <div class="bg-surface border border-border p-6 rounded-[16px] shadow-soft hover:-translate-y-1 transition-transform">
                    <p class="text-xs text-text-secondary mb-2 font-bold uppercase tracking-wider">Cartões Ativos</p>
                    <h3 class="text-2xl font-bold text-text-primary font-mono">${ativos}</h3>
                </div>
            </div>

            <div class="bg-surface p-6 rounded-[16px] border border-border shadow-soft mb-6">
                <h4 class="font-bold text-text-primary text-sm mb-4 font-primary">Projeção de Faturas</h4>
                <div class="relative h-[250px] w-full"><canvas id="reportsCartoesChart"></canvas></div>
            </div>

            <div class="bg-surface p-6 rounded-[16px] border border-border shadow-soft mb-6">
                <h4 class="font-bold text-text-primary text-sm mb-4 font-primary">Detalhamento por Cartão</h4>
                <div>${cartoesList || '<p class="text-sm text-text-secondary">Nenhum cartão ativo.</p>'}</div>
            </div>

            <div class="bg-surface p-6 rounded-[16px] border border-border shadow-soft">
                <h4 class="font-bold text-text-primary text-sm mb-4 font-primary">Detalhamento Mensal</h4>
                <div class="flex text-xs font-bold text-text-secondary uppercase tracking-wider pb-3 border-b border-border px-4">
                    <div class="w-1/3">Mês</div><div class="w-1/3 text-center">Cartões</div><div class="w-1/3 text-right">Total</div>
                </div>
                <div>${tableRows || '<p class="text-center py-6 text-sm text-text-secondary">Sem faturas projetadas.</p>'}</div>
            </div>
        `;
    },

    reportPatrimonio: (db, state) => {
        const period = state.reportPeriod || 6;
        const saldoBancario = db.bancos.reduce((a,b)=>a+b.saldo,0);
        const metasAcumuladas = db.metas.reduce((a,b)=>a+b.atual,0);
        const dividaCartoes = db.comprasCartao.reduce((a,b)=>a+b.valor,0);
        const patrimonioLiquido = (saldoBancario + metasAcumuladas) - dividaCartoes;

        const monthNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
        const today = new Date();
        let tableRows = '';

        for (let i = period - 1; i >= 0; i--) {
            const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
            let sB = Math.max(0, saldoBancario - (i * (saldoBancario * 0.15)));
            let sM = Math.max(0, metasAcumuladas - (i * (metasAcumuladas * 0.05)));
            let dC = dividaCartoes;
            let pL = (sB + sM) - dC;
            
            tableRows += `
            <div class="flex items-center justify-between p-4 border-b border-border hover:bg-bg transition-colors">
                <div class="w-1/5 text-sm font-bold text-text-primary">${monthNames[d.getMonth()]} de ${d.getFullYear()}</div>
                <div class="w-1/5 text-sm font-bold text-reserve text-center font-mono">${Utils.formatMoney(sB)}</div>
                <div class="w-1/5 text-sm font-bold text-investment text-center font-mono">${Utils.formatMoney(sM)}</div>
                <div class="w-1/5 text-sm font-bold text-credit text-center font-mono">${Utils.formatMoney(dC)}</div>
                <div class="w-1/5 text-sm font-bold text-text-primary text-right font-mono">${Utils.formatMoney(pL)}</div>
            </div>`;
        }

        return `
            <div class="flex gap-4 mb-6">
                <select data-change="setReportPeriod" class="p-2 border border-border rounded-[12px] text-sm bg-surface shadow-sm text-text-primary focus:outline-none focus:border-brand-medium">
                    <option value="3" ${period === 3 ? 'selected' : ''}>Últimos 3 meses</option>
                    <option value="6" ${period === 6 ? 'selected' : ''}>Últimos 6 meses</option>
                    <option value="12" ${period === 12 ? 'selected' : ''}>Últimos 12 meses</option>
                </select>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
                <div class="bg-surface border border-border p-6 rounded-[16px] shadow-soft hover:-translate-y-1 transition-transform">
                    <p class="text-xs text-text-secondary mb-2 font-bold tracking-wider uppercase">Saldo Bancário</p>
                    <h3 class="text-xl font-bold text-reserve font-mono">${Utils.formatMoney(saldoBancario)}</h3>
                </div>
                <div class="bg-surface border border-border p-6 rounded-[16px] shadow-soft hover:-translate-y-1 transition-transform">
                    <p class="text-xs text-text-secondary mb-2 font-bold tracking-wider uppercase">Metas/Investimentos</p>
                    <h3 class="text-xl font-bold text-investment font-mono">${Utils.formatMoney(metasAcumuladas)}</h3>
                </div>
                <div class="bg-surface border border-border p-6 rounded-[16px] shadow-soft hover:-translate-y-1 transition-transform">
                    <p class="text-xs text-text-secondary mb-2 font-bold tracking-wider uppercase">Dívida Cartões</p>
                    <h3 class="text-xl font-bold text-credit font-mono">${Utils.formatMoney(dividaCartoes)}</h3>
                </div>
                <div class="bg-surface border border-border p-6 rounded-[16px] shadow-soft hover:-translate-y-1 transition-transform border-l-4 border-l-brand-deep">
                    <p class="text-xs font-brand-deep mb-2 font-bold tracking-wider uppercase text-brand-deep">Patrimônio</p>
                    <h3 class="text-xl font-bold text-brand-deep font-mono">${Utils.formatMoney(patrimonioLiquido)}</h3>
                </div>
            </div>

            <div class="bg-surface p-6 rounded-[16px] border border-border shadow-soft mb-6">
                <h4 class="font-bold text-text-primary text-sm mb-4 font-primary">Evolução Patrimonial</h4>
                <div class="relative h-[300px] w-full"><canvas id="reportsPatrimonioChart"></canvas></div>
            </div>

            <div class="bg-surface p-6 rounded-[16px] border border-border shadow-soft">
                <h4 class="font-bold text-text-primary text-sm mb-4 font-primary">Detalhamento Mensal</h4>
                <div class="flex text-xs font-bold text-text-secondary uppercase tracking-wider pb-3 border-b border-border px-4">
                    <div class="w-1/5">Mês</div><div class="w-1/5 text-center">Saldo Bancário</div><div class="w-1/5 text-center">Metas</div><div class="w-1/5 text-center">Dívida Cartões</div><div class="w-1/5 text-right">Patrimônio</div>
                </div>
                <div>${tableRows}</div>
            </div>
        `;
    }
};