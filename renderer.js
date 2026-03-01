import { Utils } from './utils.js';
import { db, Database } from './db.js';
import { Components } from './components.js';
import { MentorEngine } from './mentorEngine.js';

export const Renderer = {
    updateDOM: (elementId, newHTML) => {
        const el = document.getElementById(elementId);
        if (!el) return;
        try { Utils.morphDOM(el, newHTML); } catch(error) { el.innerHTML = newHTML; }
    },

    renderInvoiceModal: (appState) => {
        if (appState.activeCardId) {
            const card = db.cartoes.find(c => c.id === appState.activeCardId);
            const newHTML = Components.invoiceDetailsView(card, db.comprasCartao, appState);
            Renderer.updateDOM('modal-fatura-content', newHTML);
        }
    },

    updateCategorySelects: () => {
        const optionsHtml = db.categorias.map(c => `<option value="${Utils.escapeHTML(c.nome)}">${Utils.escapeHTML(c.nome)}</option>`).join('');
        const ids = ['input-categoria', 'dc-categoria', 'orcamento-categoria', 'edit-categoria', 'agendamento-categoria'];
        ids.forEach(id => { const el = document.getElementById(id); if (el) el.innerHTML = optionsHtml; });
    },

    updateContatoSelect: () => {
        const select = document.getElementById('input-contato');
        if (select) {
            select.innerHTML = '<option value="">Nenhum</option>' + 
                db.contatos.map(c => `<option value="${c.id}">${Utils.escapeHTML(c.nome)} - ${Utils.escapeHTML(c.documento || 'Sem doc')}</option>`).join('');
        }
    },

    updateBankSelect: () => {
        const bankOptions = db.bancos.map(b => {
            const displayName = Utils.formatBankName(b);
            return `<option value="${b.id}">${Utils.escapeHTML(displayName)}</option>`;
        }).join('');

        const selectBancoTrans = document.getElementById('input-banco-trans');
        if (selectBancoTrans) {
            selectBancoTrans.innerHTML = '<option value="" disabled selected>Selecione a conta</option>' + bankOptions;
        }

        const selectBancoCartao = document.getElementById('cartao-bancoId');
        if (selectBancoCartao) {
            selectBancoCartao.innerHTML = '<option value="" disabled selected>Selecione a conta</option>' + bankOptions;
        }

        const simSelect = document.getElementById('simulador-cartao-id');
        if (simSelect) {
            simSelect.innerHTML = '<option value="" disabled selected>Selecione o cartão</option>' + 
                db.cartoes.map(c => `<option value="${c.id}">${Utils.escapeHTML(c.nome)}</option>`).join('');
        }
    },

    render: (appState, currentPage) => {
        try {
            document.querySelectorAll('.nav-item').forEach(el => {
                el.classList.remove('bg-white/10', 'text-white', 'font-bold');
                if(el.id === `nav-${currentPage}`) el.classList.add('bg-white/10', 'text-white', 'font-bold');
            });

            if (currentPage === 'Dashboard') {
                const hora = new Date().getHours();
                let saudacao = 'Boa noite';
                if (hora >= 5 && hora < 12) saudacao = 'Bom dia';
                else if (hora >= 12 && hora < 18) saudacao = 'Boa tarde';
                
                const dadosAnora = MentorEngine.extrairDadosParaAnora(db, Database);
                const resultadoMentoria = MentorEngine.calculateMentorScore(dadosAnora);

                const historicoContainer = document.getElementById('lista-historico-anora');
                if (historicoContainer && !resultadoMentoria.isOnboarding) {
                    const dataAtual = new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
                    historicoContainer.innerHTML = `
                        <div class="p-4 bg-surface border border-border rounded-[12px] relative overflow-hidden shadow-sm hover:-translate-y-0.5 transition-transform">
                            <div class="absolute top-0 left-0 w-1 h-full bg-brand-medium"></div>
                            <div class="flex justify-between items-center mb-3">
                                <p class="text-[10px] font-bold text-text-secondary uppercase tracking-wider capitalize">${dataAtual}</p>
                                <span class="text-[10px] font-bold bg-bg px-2 py-0.5 rounded border border-border text-text-primary">Score: ${resultadoMentoria.score}</span>
                            </div>
                            <div class="space-y-2 mt-2">
                                ${resultadoMentoria.insights.map(insight => `
                                    <div class="flex gap-2 items-start">
                                        <i class="fa-solid fa-angle-right text-brand-medium mt-0.5 text-[10px]"></i>
                                        <p class="text-xs text-text-primary leading-relaxed font-medium">${Utils.escapeHTML(insight)}</p>
                                    </div>
                                `).join('')}
                            </div>
                            <div class="mt-3 pt-3 border-t border-border">
                                <p class="text-[10px] font-bold text-text-secondary uppercase tracking-wider mb-1">Diretriz Executiva</p>
                                <p class="text-xs font-bold text-text-primary font-mentor italic">"${Utils.escapeHTML(resultadoMentoria.recommendation)}"</p>
                            </div>
                        </div>
                    `;
                }

                const saldoAtualGlobal = Database.getTotals().saldo;
                let insightMsg = 'Visão funcional e clara dos seus dados.';
                if(saldoAtualGlobal > 0) insightMsg = 'O seu saldo global está positivo.';
                else if (saldoAtualGlobal < 0) insightMsg = 'Atenção estratégica: O fluxo atual encontra-se negativo.';

                const actionsHtml = `
                    <button data-action="openModal" data-modal="modal-simulador" class="bg-surface border border-border text-text-primary px-4 py-2.5 rounded-[12px] text-sm font-bold hover:bg-bg transition-colors shadow-soft hover:-translate-y-0.5">Simular</button>
                    <button data-action="openModal" data-modal="modal-transacao" data-type="receita" class="bg-success text-white px-4 py-2.5 rounded-[12px] text-sm font-bold hover:bg-success/90 transition-all shadow-success-glow hover:-translate-y-0.5 flex items-center gap-2"><i class="fa-solid fa-plus"></i> Receita</button>
                    <button data-action="openModal" data-modal="modal-transacao" data-type="despesa" class="bg-danger text-white px-4 py-2.5 rounded-[12px] text-sm font-bold hover:bg-danger/90 transition-all shadow-danger-glow hover:-translate-y-0.5 flex items-center gap-2"><i class="fa-solid fa-minus"></i> Despesa</button>
                `;
                
                let dateStart, dateEnd;
                let prevDateStart, prevDateEnd;
                const targetYear = new Date().getFullYear();
                const targetMonth = new Date().getMonth();
                
                if (appState.dashboardPeriod === 'este_mes') {
                    dateStart = new Date(targetYear, targetMonth, 1);
                    dateEnd = new Date(targetYear, targetMonth + 1, 0, 23, 59, 59);
                    prevDateStart = new Date(targetYear, targetMonth - 1, 1);
                    prevDateEnd = new Date(targetYear, targetMonth, 0, 23, 59, 59);
                } else if (appState.dashboardPeriod === 'mes_passado') {
                    dateStart = new Date(targetYear, targetMonth - 1, 1);
                    dateEnd = new Date(targetYear, targetMonth, 0, 23, 59, 59);
                    prevDateStart = new Date(targetYear, targetMonth - 2, 1);
                    prevDateEnd = new Date(targetYear, targetMonth - 1, 0, 23, 59, 59);
                } else if (appState.dashboardPeriod === 'trimestre') {
                    dateStart = new Date(targetYear, targetMonth - 2, 1);
                    dateEnd = new Date(targetYear, targetMonth + 1, 0, 23, 59, 59);
                    prevDateStart = new Date(targetYear, targetMonth - 5, 1);
                    prevDateEnd = new Date(targetYear, targetMonth - 2, 0, 23, 59, 59);
                } else if (appState.dashboardPeriod === 'este_ano') {
                    dateStart = new Date(targetYear, 0, 1);
                    dateEnd = new Date(targetYear, 11, 31, 23, 59, 59);
                    prevDateStart = new Date(targetYear - 1, 0, 1);
                    prevDateEnd = new Date(targetYear - 1, 11, 31, 23, 59, 59);
                } else if (appState.dashboardPeriod.match(/^\d{4}-\d{2}-\d{2}$/)) {
                    const parts = appState.dashboardPeriod.split('-');
                    const y = parseInt(parts[0]);
                    const m = parseInt(parts[1]) - 1;
                    const d = parseInt(parts[2]);
                    dateStart = new Date(y, m, d, 0, 0, 0);
                    dateEnd = new Date(y, m, d, 23, 59, 59);
                    
                    const prev = new Date(y, m, d - 1);
                    prevDateStart = new Date(prev.getFullYear(), prev.getMonth(), prev.getDate(), 0, 0, 0);
                    prevDateEnd = new Date(prev.getFullYear(), prev.getMonth(), prev.getDate(), 23, 59, 59);
                }

                const transacoesPeriodoAtual = db.transacoes.filter(t => {
                    const d = new Date((t.data || t.id) + 'T12:00:00');
                    return d >= dateStart && d <= dateEnd;
                });
                const transacoesAnteriores = db.transacoes.filter(t => {
                    const d = new Date((t.data || t.id) + 'T12:00:00');
                    return d >= prevDateStart && d <= prevDateEnd;
                });
                
                const atual = {
                    receitas: transacoesPeriodoAtual.filter(t=>t.tipo==='receita').reduce((a,b)=>a+(b.valor||0),0),
                    despesas: transacoesPeriodoAtual.filter(t=>t.tipo==='despesa').reduce((a,b)=>a+(b.valor||0),0),
                    saldo: Database.getTotals().saldo
                };
                const anterior = {
                    receitas: transacoesAnteriores.filter(t=>t.tipo==='receita').reduce((a,b)=>a+(b.valor||0),0),
                    despesas: transacoesAnteriores.filter(t=>t.tipo==='despesa').reduce((a,b)=>a+(b.valor||0),0)
                };

                const isSpecificDate = appState.dashboardPeriod.match(/^\d{4}-\d{2}-\d{2}$/);
                const dateValue = isSpecificDate ? appState.dashboardPeriod : '';

                const filterHtml = `
                <div class="flex gap-2 border-b border-border pb-4 overflow-x-auto items-center w-full xl:w-auto">
                    <button data-action="setDashboardPeriod" data-payload="este_mes" class="px-5 py-2.5 rounded-[12px] text-sm font-bold transition-all whitespace-nowrap ${appState.dashboardPeriod === 'este_mes' ? 'bg-brand-deep text-white shadow-soft' : 'bg-transparent text-text-secondary hover:bg-border'}">Este mês</button>
                    <button data-action="setDashboardPeriod" data-payload="mes_passado" class="px-5 py-2.5 rounded-[12px] text-sm font-bold transition-all whitespace-nowrap ${appState.dashboardPeriod === 'mes_passado' ? 'bg-brand-deep text-white shadow-soft' : 'bg-transparent text-text-secondary hover:bg-border'}">Mês passado</button>
                    <button data-action="setDashboardPeriod" data-payload="trimestre" class="px-5 py-2.5 rounded-[12px] text-sm font-bold transition-all whitespace-nowrap ${appState.dashboardPeriod === 'trimestre' ? 'bg-brand-deep text-white shadow-soft' : 'bg-transparent text-text-secondary hover:bg-border'}">Trimestre</button>
                    <button data-action="setDashboardPeriod" data-payload="este_ano" class="px-5 py-2.5 rounded-[12px] text-sm font-bold transition-all whitespace-nowrap ${appState.dashboardPeriod === 'este_ano' ? 'bg-brand-deep text-white shadow-soft' : 'bg-transparent text-text-secondary hover:bg-border'}">Este ano</button>
                    
                    <div class="ml-auto flex items-center gap-2">
                        <span class="text-xs font-bold text-text-secondary uppercase tracking-wider hidden sm:block">Por dia:</span>
                        <input type="date" data-change="setDashboardDate" value="${dateValue}" title="Escolher data específica" class="px-4 py-2 text-text-primary text-sm font-bold bg-surface rounded-[12px] border border-border shadow-sm focus:outline-none focus:border-brand-medium cursor-pointer transition-all ${isSpecificDate ? 'bg-brand-deep text-white border-transparent' : ''}">
                    </div>
                </div>`;

                Renderer.updateDOM('main-content', `
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                        <div>
                            <h2 class="text-2xl font-bold text-text-primary mb-1">${saudacao}!</h2>
                            <p class="text-text-secondary text-sm">${insightMsg}</p>
                        </div>
                        <div class="flex flex-wrap gap-3">
                            ${actionsHtml}
                        </div>
                    </div>

                    ${Components.insightsSection(resultadoMentoria)}
                    ${resultadoMentoria.isOnboarding ? '' : Components.dashboardPillars(resultadoMentoria.pillars)}
                    
                    <div class="mb-10 pt-6 border-t border-border">
                        <div class="flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-4">
                            <h3 class="font-bold text-text-primary text-base tracking-tight flex items-center gap-2 font-primary">
                                <i class="fa-solid fa-wallet text-brand-medium"></i> Resumo Financeiro
                            </h3>
                            ${filterHtml}
                        </div>
                        ${Components.dashboardCards(atual, anterior)}
                    </div>
                    
                    <div class="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                        ${Components.dashboardCategories(transacoesPeriodoAtual)}
                        ${Components.dashboardRecentTransactions(transacoesPeriodoAtual.slice(0, 5), resultadoMentoria)}
                    </div>
                `);
            }
            else if (currentPage === 'Transacoes') {
                const bancoPadraoId = db.bancos.length > 0 ? db.bancos[0].id : '';
                const actionsHtml = `
                    <button data-action="iniciarImportacaoOFX" data-banco-id="${bancoPadraoId}" class="bg-surface border border-border text-text-primary px-5 py-2.5 rounded-[12px] text-sm font-bold hover:bg-bg transition-all shadow-soft flex items-center gap-2"><i class="fa-solid fa-file-import"></i> Importar OFX</button>
                    <button data-action="openModal" data-modal="modal-transacao" data-type="despesa" class="bg-brand-medium text-white px-5 py-2.5 rounded-[12px] text-sm font-bold hover:bg-brand-dark transition-all shadow-brand-glow hover:-translate-y-0.5 flex items-center gap-2"><i class="fa-solid fa-plus"></i> Novo Lançamento</button>
                `;
                
                let filtered = db.transacoes;
                const f = appState.filters;
                
                if(f.desc) {
                    const termoBusca = f.desc.toLowerCase();
                    filtered = filtered.filter(t => {
                        const textoRef = t.codigoRef ? t.codigoRef.toLowerCase() : `tx-${t.id.toString(36).substring(0,6).toLowerCase()}`;
                        return t.desc.toLowerCase().includes(termoBusca) || textoRef.includes(termoBusca);
                    });
                }
                if(f.categoria) filtered = filtered.filter(t => t.categoria === f.categoria);
                if(f.mes !== '') filtered = filtered.filter(t => new Date(t.data || t.id).getMonth() === parseInt(f.mes));
                if(f.bancoId) {
                    const [type, id] = f.bancoId.split('_');
                    if(type === 'banco') filtered = filtered.filter(t => !t.isCartao && t.bancoId == id);
                    if(type === 'cartao') filtered = filtered.filter(t => t.isCartao && t.bancoId == id);
                }

                filtered.sort((a, b) => new Date(b.data) - new Date(a.data));

                const totalItems = filtered.length;
                const perPage = appState.txPerPage || 10;
                const totalPages = Math.ceil(totalItems / perPage) || 1;
                
                let currentPage = appState.txPage || 1;
                if (currentPage > totalPages) currentPage = totalPages;
                if (currentPage < 1) currentPage = 1;

                const startIndex = (currentPage - 1) * perPage;
                const pagedTransactions = filtered.slice(startIndex, startIndex + perPage);

                let pageButtons = '';
                for (let i = 1; i <= totalPages; i++) {
                    if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
                        pageButtons += `<button data-action="setTxPage" data-payload="${i}" class="w-8 h-8 flex items-center justify-center rounded-[8px] text-sm font-bold transition-colors ${i === currentPage ? 'bg-brand-medium text-white shadow-soft' : 'bg-surface border border-border text-text-secondary hover:bg-border'}">${i}</button>`;
                    } else if (i === currentPage - 2 || i === currentPage + 2) {
                        if (!pageButtons.endsWith('...</span>')) {
                            pageButtons += `<span class="text-text-secondary px-1">...</span>`;
                        }
                    }
                }

                const paginationHtml = totalItems > 0 ? `
                    <div class="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 pt-6 border-t border-border">
                        <div class="flex items-center gap-2 text-sm text-text-secondary">
                            <span>Exibir:</span>
                            <select data-change="changeTxPerPage" class="bg-surface border border-border rounded-[8px] p-1.5 text-text-primary outline-none focus:border-brand-medium cursor-pointer">
                                <option value="10" ${perPage === 10 ? 'selected' : ''}>10</option>
                                <option value="20" ${perPage === 20 ? 'selected' : ''}>20</option>
                                <option value="50" ${perPage === 50 ? 'selected' : ''}>50</option>
                                <option value="100" ${perPage === 100 ? 'selected' : ''}>100</option>
                            </select>
                            <span>por página</span>
                        </div>
                        <div class="flex items-center gap-1">
                            <button data-action="setTxPage" data-payload="${currentPage - 1}" ${currentPage === 1 ? 'disabled' : ''} class="w-8 h-8 flex items-center justify-center rounded-[8px] text-sm font-bold bg-surface border border-border text-text-secondary hover:bg-border transition-colors disabled:opacity-50 disabled:cursor-not-allowed"><i class="fa-solid fa-chevron-left"></i></button>
                            ${pageButtons}
                            <button data-action="setTxPage" data-payload="${currentPage + 1}" ${currentPage === totalPages ? 'disabled' : ''} class="w-8 h-8 flex items-center justify-center rounded-[8px] text-sm font-bold bg-surface border border-border text-text-secondary hover:bg-border transition-colors disabled:opacity-50 disabled:cursor-not-allowed"><i class="fa-solid fa-chevron-right"></i></button>
                        </div>
                    </div>
                ` : '';

                Renderer.updateDOM('main-content', `
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                        <div>
                            <h2 class="text-2xl font-bold text-text-primary mb-1">Transações</h2>
                            <p class="text-text-secondary text-sm">Acompanhe e filtre suas movimentações.</p>
                        </div>
                        <div class="flex flex-wrap gap-3">
                            ${actionsHtml}
                        </div>
                    </div>

                    <div class="bg-surface p-6 rounded-[16px] border border-border shadow-soft mb-6 transition-colors duration-300">
                        ${Components.filtersSection(f, db.bancos, db.categorias, db.cartoes)}
                    </div>
                    <div class="bg-surface p-6 rounded-[16px] border border-border shadow-soft transition-colors duration-300 flex flex-col min-h-[400px]">
                        ${Components.transactionList(pagedTransactions, appState)}
                        ${paginationHtml}
                    </div>
                `);
            }
            else if (currentPage === 'Agendamentos') {
                const actionsHtml = `<button data-action="openModal" data-modal="modal-agendamento" class="bg-brand-deep hover:bg-brand-dark text-white px-5 py-2.5 rounded-[12px] text-sm font-bold transition-all shadow-deep-glow flex items-center gap-2 hover:-translate-y-0.5"><i class="fa-solid fa-plus"></i> Nova Conta</button>`;
                
                Renderer.updateDOM('main-content', `
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                        <div>
                            <h2 class="text-2xl font-bold text-text-primary mb-1">Contas a Pagar e Receber</h2>
                            <p class="text-text-secondary text-sm">Gerencie suas obrigações e previsões financeiras.</p>
                        </div>
                        <div class="flex flex-wrap gap-3">
                            ${actionsHtml}
                        </div>
                    </div>
                    ${Components.agendamentosPage(db, appState)}
                `);
            }
            else if (currentPage === 'Contas') {
                const bancoPadraoId = db.bancos.length > 0 ? db.bancos[0].id : '';
                const actionsHtml = `
                    <button data-action="iniciarImportacaoOFX" data-banco-id="${bancoPadraoId}" class="bg-surface border border-border text-text-primary px-5 py-2.5 rounded-[12px] text-sm font-bold hover:bg-bg transition-all shadow-soft flex items-center gap-2"><i class="fa-solid fa-file-import"></i> Importar OFX</button>
                    <button data-action="openModal" data-modal="modal-banco" class="bg-surface border border-border text-text-primary px-5 py-2.5 rounded-[12px] text-sm font-bold hover:bg-bg transition-all shadow-soft"><i class="fa-solid fa-building-columns mr-2"></i> Nova Conta</button>
                    <button data-action="openModal" data-modal="modal-cartao" class="bg-brand-medium text-white px-5 py-2.5 rounded-[12px] text-sm font-bold hover:bg-brand-dark transition-all shadow-brand-glow hover:-translate-y-0.5"><i class="fa-regular fa-credit-card mr-2"></i> Novo Cartão</button>
                `;
                
                const selectBancosCartao = document.getElementById('cartao-bancoId');
                if(selectBancosCartao) {
                    const bankOptions = db.bancos.map(b => {
                        const displayName = Utils.formatBankName(b);
                        return `<option value="${b.id}">${Utils.escapeHTML(displayName)}</option>`;
                    }).join('');
                    selectBancosCartao.innerHTML = '<option value="" disabled selected>Selecione a conta</option>' + bankOptions;
                }

                Renderer.updateDOM('main-content', `
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                        <div>
                            <h2 class="text-2xl font-bold text-text-primary mb-1">Contas Bancárias</h2>
                            <p class="text-text-secondary text-sm">Gerencie seus saldos e faturas.</p>
                        </div>
                        <div class="flex flex-wrap gap-3">
                            ${actionsHtml}
                        </div>
                    </div>
                    ${Components.contasDashboard(db.bancos, db.cartoes, db.comprasCartao, appState)}
                `);
            }
            else if (currentPage === 'Metas') {
                const actionsHtml = `<button data-action="openModal" data-modal="modal-meta" class="bg-brand-medium text-white px-6 py-2.5 rounded-[12px] font-bold text-sm shadow-brand-glow hover:-translate-y-0.5 transition-all hover:bg-brand-dark"><i class="fa-solid fa-plus mr-2"></i> Criar Meta</button>`;
                
                Renderer.updateDOM('main-content', `
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                        <div>
                            <h2 class="text-2xl font-bold text-text-primary mb-1">Metas e Reservas</h2>
                            <p class="text-text-secondary text-sm">Planeje seus objetivos financeiros.</p>
                        </div>
                        <div class="flex flex-wrap gap-3">
                            ${actionsHtml}
                        </div>
                    </div>
                    ${Components.goalsPage(db.metas, db.transacoes)}
                `);
            }
            else if (currentPage === 'Orcamento') {
                const actionsHtml = `<button data-action="openModal" data-modal="modal-orcamento" class="bg-brand-medium text-white px-5 py-2.5 rounded-[12px] text-sm font-bold shadow-brand-glow hover:-translate-y-0.5 hover:bg-brand-dark transition-all"><i class="fa-solid fa-plus mr-2"></i> Definir Limite</button>`;
                
                Renderer.updateDOM('main-content', `
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                        <div>
                            <h2 class="text-2xl font-bold text-text-primary mb-1">Orçamento Mensal</h2>
                            <p class="text-text-secondary text-sm">Estabeleça limites e controle seus gastos.</p>
                        </div>
                        <div class="flex flex-wrap gap-3">
                            ${actionsHtml}
                        </div>
                    </div>
                    ${Components.budgetView(db.orcamentos, db.transacoes, appState)}
                `);
            }
            else if (currentPage === 'Relatorios') {
                const h = new Date();
                const firstDay = `01/${h.getMonth() < 9 ? '0'+(h.getMonth()+1) : h.getMonth()+1}`;
                const lastDay = new Date(h.getFullYear(), h.getMonth() + 1, 0).getDate();
                const lastDayStr = `${lastDay}/${h.getMonth() < 9 ? '0'+(h.getMonth()+1) : h.getMonth()+1}/${h.getFullYear()}`;

                const actionsHtml = `
                    <button class="bg-surface border border-border text-text-primary px-4 py-2.5 rounded-[12px] text-sm font-bold shadow-soft flex items-center gap-2 hover:bg-bg">
                        <i class="fa-regular fa-calendar"></i> ${firstDay} - ${lastDayStr}
                    </button>
                    <button data-action="exportPDF" class="bg-brand-deep text-white px-5 py-2.5 rounded-[12px] text-sm font-bold shadow-soft flex items-center gap-2 hover:bg-brand-dark transition-transform hover:-translate-y-0.5">
                        <i class="fa-solid fa-download"></i> Exportar PDF
                    </button>
                `;

                Renderer.updateDOM('main-content', `
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                        <div>
                            <h2 class="text-2xl font-bold text-text-primary mb-1">Relatórios</h2>
                            <p class="text-text-secondary text-sm">Análises detalhadas da sua inteligência financeira.</p>
                        </div>
                        <div class="flex flex-wrap gap-3">
                            ${actionsHtml}
                        </div>
                    </div>
                    ${Components.reportsPage(db, appState)}
                `);
            }
            else if (currentPage === 'Categorias') {
                Renderer.updateDOM('main-content', `
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                        <div>
                            <h2 class="text-2xl font-bold text-text-primary mb-1">Categorias</h2>
                            <p class="text-text-secondary text-sm">Analise o progresso e personalize as categorias do seu sistema.</p>
                        </div>
                    </div>
                    ${Components.categoriesPage(db, appState)}
                `);
            }
            else if (currentPage === 'Configuracoes') {
                Renderer.updateDOM('main-content', `
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                        <div>
                            <h2 class="text-2xl font-bold text-text-primary mb-1">Configurações</h2>
                            <p class="text-text-secondary text-sm">Gerencie seu perfil e as configurações do sistema.</p>
                        </div>
                    </div>
                    ${Components.settingsPage(db)}
                `);
            }
            else if (currentPage === 'Contatos') {
                const actionsHtml = `<button data-action="openModal" data-modal="modal-contato" class="bg-brand-medium text-white px-6 py-2.5 rounded-[12px] font-bold text-sm shadow-brand-glow hover:-translate-y-0.5 hover:bg-brand-dark transition-all"><i class="fa-solid fa-plus mr-2"></i> Novo Registro</button>`;
                
                Renderer.updateDOM('main-content', `
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                        <div>
                            <h2 class="text-2xl font-bold text-text-primary mb-1">Contatos</h2>
                            <p class="text-text-secondary text-sm">Associe nomes às suas transações.</p>
                        </div>
                        <div class="flex flex-wrap gap-3">
                            ${actionsHtml}
                        </div>
                    </div>
                    ${Components.contatosPage(db.contatos)}
                `);
            }

        } catch (err) {
            console.error(err);
            const el = document.getElementById('main-content');
            if (el) {
                el.innerHTML = `
                <div class="bg-surface text-text-primary p-8 rounded-[16px] border border-danger mt-6 shadow-soft max-w-2xl mx-auto">
                    <h3 class="font-bold text-2xl mb-4 flex items-center gap-3 font-primary"><i class="fa-solid fa-bug text-danger"></i> Erro de Leitura</h3>
                    <p class="mb-4 text-text-secondary">Foi encontrado um problema com a estrutura de dados salva neste navegador.</p>
                    <div class="font-mono text-xs bg-bg p-4 rounded-[12px] border border-border overflow-x-auto text-text-primary mb-6">
                        <strong>ERRO TÉCNICO:</strong><br>${err.message}
                    </div>
                    <div class="flex gap-4">
                        <button data-action="exportBackup" class="flex-1 bg-brand-deep text-white px-5 py-3 rounded-[12px] font-bold shadow-soft hover:bg-brand-dark transition-colors text-center">
                            1. Fazer Backup
                        </button>
                        <button onclick="if(confirm('Atenção: Esta ação irá apagar os dados do navegador para resolver o erro. Confirma?')) { localStorage.clear(); window.location.reload(); }" class="flex-1 bg-surface border border-border text-danger px-5 py-3 rounded-[12px] font-bold hover:bg-bg transition-colors text-center">
                            2. Limpar Cache
                        </button>
                    </div>
                </div>`;
            }
        }
    }
};