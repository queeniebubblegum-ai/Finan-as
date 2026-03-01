import { Utils } from './utils.js';
import { Database, db, collections } from './db.js';
import { Notifications } from './notifications.js';
import { ChartManager } from './charts.js';
import { createReactiveState } from './store.js';
import { Router } from './router.js';
import { EventManager } from './events.js';
import { Renderer } from './renderer.js';

export const App = {
    currentPage: 'Dashboard',
    renderQueue: null,
    isInitialized: false,
    
    viewState: createReactiveState({
        activeCardId: null,
        invoiceMonth: new Date().getMonth(),
        invoiceYear: new Date().getFullYear(),
        budgetMonth: new Date().getMonth(),
        budgetYear: new Date().getFullYear(),
        filters: { desc: '', categoria: '', bancoId: '', mes: '' },
        reportTab: 'fluxo',
        isNotifOpen: false,
        notifTab: 'alertas',
        dashboardPeriod: 'este_mes',
        reportPeriod: 6,
        selectedTransactions: [],
        ofxPendente: null,
        ofxPendenteSaldoFinal: null, // Guardar o saldo final que veio no ficheiro OFX
        rawOfxString: null,
        bancoAlvoOFX: null,
        txPage: 1,
        txPerPage: 10
    }, () => {
        if (App.scheduleRender) App.scheduleRender();
    }),

    init: () => {
        if (App.isInitialized) return;
        App.isInitialized = true;

        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('./service-worker.js').catch(err => {
                console.warn('Aviso no registro do Service Worker:', err);
            });
        }

        document.addEventListener('db-updated', () => { 
            App.scheduleRender(); 
            Notifications.updateBadge(); 
        });
        const hoje = new Date().toISOString().split('T')[0];
        
        ['input-data-trans', 'dc-data', 'simulador-data'].forEach(id => {
            const el = document.getElementById(id);
            if(el) el.value = hoje;
        });
        
        try {
            EventManager.setup();

            const startPage = Router.init((page, skipHistory) => {
                App.closeModal();
                App.navigate(page, skipHistory);
            });
            
            App.currentPage = startPage;

            Notifications.engine();
            App.autoProvisionInvoices(); 
            App.scheduleRender();
            Renderer.updateBankSelect(); 
            Renderer.updateCategorySelects();
            Renderer.updateContatoSelect();
            App.setupSmartCategories(); 
            App.checkAutoBackup();
            Notifications.updateBadge();
        } catch(e) {
            console.error("Erro na inicialização:", e);
        }
    },

    autoProvisionInvoices: () => {
        if (!db.cartoes || db.cartoes.length === 0 || !db.comprasCartao || db.comprasCartao.length === 0) return;
        
        const hoje = new Date();
        let mudou = false;

        for (let i = 0; i < 6; i++) {
            const mesAlvo = new Date(hoje.getFullYear(), hoje.getMonth() + i, 1);
            const refMonth = `${mesAlvo.getFullYear()}-${String(mesAlvo.getMonth() + 1).padStart(2, '0')}`;

            db.cartoes.forEach(cartao => {
                const parcelasDoMes = db.comprasCartao.filter(c => {
                    if (c.cartaoId !== cartao.id) return false;
                    const dataParcela = new Date(c.data + 'T12:00:00');
                    return dataParcela.getMonth() === mesAlvo.getMonth() && dataParcela.getFullYear() === mesAlvo.getFullYear();
                });

                const invoiceTotal = parcelasDoMes.reduce((acc, curr) => acc + curr.valor, 0);

                if (invoiceTotal > 0) {
                    const agendamentoExistente = db.agendamentos.find(a => 
                        a.cartaoId === cartao.id && 
                        a.mesReferencia === refMonth && 
                        a.categoria === 'Fatura Cartão'
                    );

                    let diaVencimento = cartao.vencimento;
                    let dataVenc = new Date(mesAlvo.getFullYear(), mesAlvo.getMonth(), diaVencimento);
                    
                    if (!agendamentoExistente) {
                        Database.add('agendamentos', {
                            id: Date.now() + Math.random(),
                            desc: `Fatura ${cartao.nome}`,
                            valor: invoiceTotal,
                            dataVencimento: dataVenc.toISOString().split('T')[0],
                            categoria: 'Fatura Cartão',
                            status: 'pendente',
                            cartaoId: cartao.id,
                            mesReferencia: refMonth,
                            tipo: 'despesa'
                        });
                        mudou = true;
                    } else if (Math.abs(agendamentoExistente.valor - invoiceTotal) > 0.01) {
                        Database.updateAgendamento(agendamentoExistente.id, { valor: invoiceTotal });
                        mudou = true;
                    }
                }
            });
        }
        
        if (mudou) App.scheduleRender();
    },

    markAgendamentoPaid: (id) => {
        const agendamento = db.agendamentos.find(a => a.id.toString() === id.toString());
        if(!agendamento) return;

        Database.updateAgendamento(id, { status: 'pago' });

        let txCategoria = agendamento.categoria;
        let txDesc = agendamento.desc;

        if (agendamento.categoria === 'Fatura Cartão') {
            txCategoria = 'Pagamento de Fatura';
        }

        Database.add('transacoes', {
            id: Date.now(),
            desc: txDesc,
            valor: agendamento.valor,
            tipo: agendamento.tipo || 'despesa',
            categoria: txCategoria,
            bancoId: agendamento.bancoId || (db.bancos.length > 0 ? db.bancos[0].id : null),
            isCartao: false,
            formaPagamento: 'Automático (Agendamento)',
            data: new Date().toISOString().split('T')[0]
        });

        Utils.showToast('Conta marcada como paga e lançada no extrato!', 'success');
        App.scheduleRender();
    },

    updateDOM: (id, html) => Renderer.updateDOM(id, html),
    
    updateBankSelect: () => {
        Renderer.updateBankSelect();
    },

    updateCartaoSelect: (bancoId) => {
        const selectCartao = document.getElementById('input-cartao-trans');
        if(!selectCartao) return;
        const cartoesDaConta = db.cartoes.filter(c => c.bancoId.toString() === bancoId.toString());
        if(cartoesDaConta.length > 0) {
            selectCartao.innerHTML = cartoesDaConta.map(c => `<option value="${c.id}">${Utils.escapeHTML(c.nome)}</option>`).join('');
        } else {
            selectCartao.innerHTML = '<option value="" disabled selected>Nenhum cartão para esta conta</option>';
        }
    },

    updateCategorySelects: () => Renderer.updateCategorySelects(),
    updateContatoSelect: () => Renderer.updateContatoSelect(),
    renderInvoiceModal: () => Renderer.renderInvoiceModal(App.viewState),

    updateSidebarProfile: () => {
        const perfilDiv = document.getElementById('nav-Configuracoes-perfil');
        if (!perfilDiv || !db.usuario) return;
        
        const img = perfilDiv.querySelector('img');
        const nome = perfilDiv.querySelector('span.text-sm');
        const subtitulo = perfilDiv.querySelector('span.text-\\[10px\\]');
        
        if (img) img.src = db.usuario.fotoUrl || 'assets/perfil.png';
        if (nome) nome.innerText = db.usuario.nome || 'Maria Eduarda';
        if (subtitulo) subtitulo.innerText = db.usuario.subtitulo || 'Analista Pleno';
    },

    scheduleRender: () => {
        if (App.renderQueue) cancelAnimationFrame(App.renderQueue);
        App.renderQueue = requestAnimationFrame(() => {
            Renderer.render(App.viewState, App.currentPage);
            App.updateSidebarProfile();
            
            if (App.currentPage === 'Relatorios') {
                requestAnimationFrame(() => { ChartManager.renderAll(App.viewState, db); });
            } else if (App.currentPage === 'Categorias') {
                requestAnimationFrame(() => {
                    if (typeof ChartManager !== 'undefined' && ChartManager.renderCategoriasPageChart) {
                        ChartManager.renderCategoriasPageChart(db);
                    }
                });
            }
            App.renderQueue = null;
        });
    },

    exportToPDF: () => {
        const element = document.getElementById('relatorio-export');
        if (!element) return;
        Utils.showToast('Preparando documento PDF, aguarde...', 'success');
        const opt = {
            margin:       [10, 10, 10, 10],
            filename:     `relatorio_${App.viewState.reportTab}_${new Date().getTime()}.pdf`,
            image:        { type: 'jpeg', quality: 0.98 },
            html2canvas:  { scale: 2, useCORS: true },
            jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };
        const originalBg = element.style.backgroundColor;
        const isDark = document.documentElement.classList.contains('dark');
        element.style.backgroundColor = isDark ? '#0F172A' : '#F8F9FD';
        element.style.padding = '20px';
        html2pdf().set(opt).from(element).save().then(() => {
            element.style.backgroundColor = originalBg; element.style.padding = ''; Utils.showToast('PDF exportado com sucesso!', 'success');
        }).catch(err => {
            element.style.backgroundColor = originalBg; element.style.padding = ''; Utils.showToast('Ocorreu um erro na exportação.', 'error');
        });
    },

    checkAutoBackup: () => {
        const hojeStr = new Date().toISOString().split('T')[0];
        const lastBackup = localStorage.getItem('nuvora_last_backup');
        if (lastBackup !== hojeStr && db.transacoes.length > 0) {
            Utils.showToast('Gerando backup automático diário...', 'success');
            setTimeout(() => { App.exportBackup(true); }, 2000);
        }
    },

    setupSmartCategories: () => {
        const setups = [
            { descId: 'input-desc', catId: 'input-categoria', badgeId: 'smart-category-badge' },
            { descId: 'dc-desc', catId: 'dc-categoria', badgeId: null },
            { descId: 'agendamento-desc', catId: 'agendamento-categoria', badgeId: null }
        ];

        const rules = {
            'mercado': 'Alimentação', 'supermercado': 'Alimentação', 'atacadao': 'Alimentação', 'assai': 'Alimentação', 'fort': 'Alimentação', 'comper': 'Alimentação',
            'ifood': 'Alimentação', 'padaria': 'Alimentação', 'restaurante': 'Alimentação', 'lanche': 'Alimentação', 'pizza': 'Alimentação',
            'hamburguer': 'Alimentação', 'mcdonalds': 'Alimentação', 'bk': 'Alimentação', 'burger king': 'Alimentação', 'sorvete': 'Alimentação',
            'acougue': 'Alimentação', 'hortifruti': 'Alimentação', 'bar': 'Alimentação', 'cafe': 'Alimentação', 'bebida': 'Alimentação', 'agua': 'Alimentação',
            
            'uber': 'Transporte', '99': 'Transporte', 'taxi': 'Transporte', 'gasolina': 'Transporte', 'posto': 'Transporte', 'etanol': 'Transporte',
            'combustivel': 'Transporte', 'onibus': 'Transporte', 'metro': 'Transporte', 'passagem': 'Transporte', 'voo': 'Transporte', 
            'estacionamento': 'Transporte', 'pedagio': 'Transporte', 'mecanico': 'Transporte', 'oficina': 'Transporte', 'pneu': 'Transporte',
            'ipva': 'Transporte', 'multa': 'Transporte', 'biz': 'Transporte', 'moto': 'Transporte', 'carro': 'Transporte', 'honda': 'Transporte',
            
            'aluguel': 'Moradia', 'condominio': 'Moradia', 'luz': 'Moradia', 'energisa': 'Moradia', 'energia': 'Moradia', 'sanesul': 'Moradia',
            'internet': 'Moradia', 'net': 'Moradia', 'claro': 'Moradia', 'vivo': 'Moradia', 'tim': 'Moradia', 'celular': 'Moradia',
            'gas': 'Moradia', 'iptu': 'Moradia', 'faxina': 'Moradia', 'diarista': 'Moradia', 'reforma': 'Moradia',
            
            'netflix': 'Lazer', 'cinema': 'Lazer', 'spotify': 'Lazer', 'jogo': 'Lazer', 'steam': 'Lazer', 'show': 'Lazer', 
            'teatro': 'Lazer', 'festa': 'Lazer', 'ingresso': 'Lazer', 'viagem': 'Lazer', 'hotel': 'Lazer', 'airbnb': 'Lazer',
            'prime video': 'Lazer', 'disney': 'Lazer', 'hbo': 'Lazer', 'playstation': 'Lazer', 'xbox': 'Lazer', 'nintendo': 'Lazer',
            
            'farmacia': 'Saúde', 'remedio': 'Saúde', 'medico': 'Saúde', 'terapia': 'Saúde', 'psicologo': 'Saúde', 'dentista': 'Saúde',
            'hospital': 'Saúde', 'exame': 'Saúde', 'otica': 'Saúde', 'academia': 'Saúde', 'crossfit': 'Saúde', 'suplemento': 'Saúde', 'whey': 'Saúde',
            
            'salario': 'Salário', 'adiantamento': 'Salário', 'vale': 'Salário', 'decimo': 'Salário', 'ferias': 'Salário', 'bonus': 'Salário',
            'restituicao': 'Salário', 'rendimento': 'Salário', 'dividendo': 'Salário', 'pix recebido': 'Salário',
            
            'faculdade': 'Educação', 'escola': 'Educação', 'curso': 'Educação', 'livro': 'Educação', 'material': 'Educação', 
            'papelaria': 'Educação', 'mensalidade': 'Educação', 'cpa': 'Educação', 'certificacao': 'Educação', 'anbima': 'Educação',
            
            'roupa': 'Compras', 'sapato': 'Compras', 'tenis': 'Compras', 'bolsa': 'Compras', 'maquiagem': 'Compras', 'perfume': 'Compras',
            'cabelo': 'Compras', 'salao': 'Compras', 'barbearia': 'Compras', 'unha': 'Compras', 'pet': 'Compras', 'racao': 'Compras',
            'veterinario': 'Compras', 'presente': 'Compras', 'shopee': 'Compras', 'shein': 'Compras', 'mercado livre': 'Compras', 
            'amazon': 'Compras', 'aliexpress': 'Compras', 'loja': 'Compras', 'shopping': 'Compras',
            
            'contador': 'Serviços', 'advogado': 'Serviços', 'taxa': 'Serviços', 'imposto': 'Serviços', 'seguro': 'Serviços', 'cartorio': 'Serviços'
        };

        setups.forEach(({ descId, catId, badgeId }) => {
            const descInput = document.getElementById(descId);
            const catSelect = document.getElementById(catId);
            const smartBadge = badgeId ? document.getElementById(badgeId) : null;

            if(descInput && catSelect) {
                descInput.addEventListener('input', (e) => {
                    const val = e.target.value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                    let matchFound = false;
                    
                    for (const [key, category] of Object.entries(rules)) {
                        const keyNoAccents = key.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                        
                        if (val.includes(keyNoAccents)) {
                            const originalCat = db.categorias.find(c => c.nome.toLowerCase() === category.toLowerCase());
                            if (originalCat) {
                                catSelect.value = originalCat.nome;
                                if (smartBadge) {
                                    smartBadge.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles"></i> Anora classificou como <strong>${originalCat.nome}</strong>`;
                                    smartBadge.classList.remove('hidden');
                                    smartBadge.classList.add('flex');
                                }
                                matchFound = true;
                            }
                            break;
                        }
                    }
                    
                    if (!matchFound && smartBadge) {
                        smartBadge.classList.add('hidden');
                        smartBadge.classList.remove('flex');
                    }
                });
            }
        });
    },

    navigate: (page, skipHistory = false) => { 
        App.closeModal(); 
        App.viewState.selectedTransactions = []; 
        App.currentPage = page; 
        Router.navigate(page, skipHistory);
        App.scheduleRender(); 
    },
    
    setDashboardPeriod: (period) => { App.viewState.dashboardPeriod = period; },
    setReportPeriod: (months) => { App.viewState.reportPeriod = parseInt(months); },
    setReportTab: (tab) => { App.viewState.reportTab = tab; },
    
    setTxPage: (page) => {
        App.viewState.txPage = parseInt(page);
    },
    
    setTxPerPage: (limit) => {
        App.viewState.txPerPage = parseInt(limit);
        App.viewState.txPage = 1;
    },

    setFilter: (key, value) => { 
        App.viewState.selectedTransactions = []; 
        App.viewState.filters[key] = value; 
        App.viewState.txPage = 1; 
    },
    
    clearFilters: () => { 
        App.viewState.selectedTransactions = []; 
        App.viewState.filters = { desc: '', categoria: '', bancoId: '', mes: '' }; 
        App.viewState.txPage = 1; 
    },
    
    changeMonth: (type, direction) => {
        App.viewState.selectedTransactions = [];
        let m = type === 'invoice' ? App.viewState.invoiceMonth : App.viewState.budgetMonth;
        let y = type === 'invoice' ? App.viewState.invoiceYear : App.viewState.budgetYear;
        m += direction;
        if (m > 11) { m = 0; y++; }
        else if (m < 0) { m = 11; y--; }

        if (type === 'invoice') { 
            App.viewState.invoiceMonth = m; App.viewState.invoiceYear = y; 
            if(document.getElementById('modal-fatura-detalhes').classList.contains('flex')) Renderer.renderInvoiceModal(App.viewState);
        } else { 
            App.viewState.budgetMonth = m; App.viewState.budgetYear = y; 
        }
    },
    
    openCardExpenseModal: (id, nome) => {
        document.getElementById('dc-cartao-id').value = id;
        document.getElementById('modal-card-name-display').innerText = nome;
        const simContainer = document.getElementById('dc-simulacao-resultado');
        if(simContainer) { simContainer.innerHTML = ''; simContainer.classList.add('hidden'); }
        App.openModal('modal-despesa-cartao');
    },

    openInvoiceDetails: (cardId) => {
        App.viewState.activeCardId = cardId;
        const hoje = new Date();
        App.viewState.invoiceMonth = hoje.getMonth();
        App.viewState.invoiceYear = hoje.getFullYear();
        Renderer.renderInvoiceModal(App.viewState);
        document.getElementById('modal-fatura-detalhes').classList.remove('hidden');
        document.getElementById('modal-fatura-detalhes').classList.add('flex');
    },

    closeInvoiceDetails: () => {
        App.viewState.selectedTransactions = [];
        document.getElementById('modal-fatura-detalhes').classList.add('hidden');
        document.getElementById('modal-fatura-detalhes').classList.remove('flex');
        App.viewState.activeCardId = null;
    },

    iniciarImportacaoOFX: (bancoId) => {
        App.viewState.bancoAlvoOFX = bancoId || '';
        document.getElementById('input-ofx-file').click();
    },

    handleOFXUpload: (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const bancoIdPrevio = App.viewState.bancoAlvoOFX || '';
        const reader = new FileReader();

        reader.onload = (event) => {
            App.viewState.rawOfxString = event.target.result;
            App.processarEVerificarDuplicidades(event.target.result, bancoIdPrevio);
            e.target.value = ''; 
        };

        reader.readAsText(file);
    },

    handleOfxBancoChange: (novoBancoId) => {
        if(App.viewState.rawOfxString) {
            App.processarEVerificarDuplicidades(App.viewState.rawOfxString, novoBancoId);
        }
    },

    processarEVerificarDuplicidades: (ofxString, bancoId) => {
        const parsedData = Utils.parseOFX(ofxString);
        const transacoesOFX = parsedData.transactions;

        const selectBanco = document.getElementById('ofx-banco-alvo-id');
        if (selectBanco) {
            let optionsHtml = `<option value="" disabled ${!bancoId ? 'selected' : ''}>Selecione a conta...</option>`;
            optionsHtml += db.bancos.map(b => {
                const displayName = Utils.formatBankName(b);
                return `<option value="${b.id}" ${bancoId && b.id.toString() === bancoId.toString() ? 'selected' : ''}>${Utils.escapeHTML(displayName)}</option>`;
            }).join('');
            selectBanco.innerHTML = optionsHtml;
        }

        const formatD = d => d ? d.split('-').reverse().join('/') : '--/--/----';
        const headerDatas = document.getElementById('ofx-header-datas');
        if (headerDatas) {
            headerDatas.innerText = `Período: ${formatD(parsedData.dtStart)} a ${formatD(parsedData.dtEnd)}`;
        }
        
        App.viewState.ofxPendenteSaldoFinal = parsedData.balance;

        const lblSaldo = document.getElementById('ofx-saldo-final-lbl');
        if (lblSaldo) {
            lblSaldo.innerText = parsedData.balance !== null ? Utils.formatMoney(parsedData.balance) : 'Não informado';
        }

        const chkSaldo = document.getElementById('ofx-confirmar-saldo');
        if (chkSaldo) chkSaldo.checked = false;

        let transacoesExistentes = [];
        let dataCriacaoBanco = null;
        
        if (bancoId) {
            transacoesExistentes = db.transacoes.filter(t => t.bancoId.toString() === bancoId.toString());
            const bancoAlvo = db.bancos.find(b => b.id.toString() === bancoId.toString());
            if (bancoAlvo && bancoAlvo.dataCriacao) {
                dataCriacaoBanco = new Date(bancoAlvo.dataCriacao + 'T12:00:00');
            }
        }

        let countNovos = 0;
        let countDuplicadosOuIgnorados = 0;

        App.viewState.ofxPendente = transacoesOFX.map(ofx => {
            const ofxDescLimpa = ofx.desc.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
            const dataOfx = new Date(ofx.data + 'T12:00:00');

            // Regra de Ouro: Ignora se for anterior ou igual à criação da conta (para não duplicar o saldo inicial)
            const isRetroativa = dataCriacaoBanco && dataOfx <= dataCriacaoBanco;

            const duplicata = bancoId ? transacoesExistentes.find(t => {
                if (Math.abs(t.valor) !== Math.abs(ofx.valor)) return false;
                
                const dataT = new Date(t.data + 'T12:00:00');
                const diffDias = Math.abs((dataOfx - dataT) / (1000 * 60 * 60 * 24));
                if (diffDias > 2) return false;

                const tDescLimpa = t.desc.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                const palavrasChave = tDescLimpa.split(' ').filter(p => p.length > 2);
                
                return palavrasChave.some(p => ofxDescLimpa.includes(p)) || 
                       ofxDescLimpa.includes(tDescLimpa) || 
                       tDescLimpa.includes(ofxDescLimpa);
            }) : null;

            let status = 'nova';
            if (duplicata) status = 'duplicada';
            else if (isRetroativa) status = 'ignorada_saldo_inicial';

            if (status !== 'nova') countDuplicadosOuIgnorados++; else countNovos++;

            return {
                ...ofx,
                idTemp: Date.now() + Math.random().toString(36).substring(2, 9),
                status: status,
                transacaoOriginal: duplicata || null,
                selecionado: (status === 'nova') 
            };
        });

        document.getElementById('ofx-count-novos').innerText = countNovos;
        document.getElementById('ofx-count-duplicados').innerText = countDuplicadosOuIgnorados;

        App.renderOFXReviewList();
        App.openModal('modal-revisao-ofx');
    },

    renderOFXReviewList: () => {
        const container = document.getElementById('lista-revisao-ofx');
        container.innerHTML = '';

        if (!App.viewState.ofxPendente || App.viewState.ofxPendente.length === 0) {
            container.innerHTML = '<p class="text-center text-text-secondary py-10">Nenhuma transação encontrada no arquivo.</p>';
            return;
        }

        const html = App.viewState.ofxPendente.map(item => {
            const isDuplicada = item.status === 'duplicada';
            const isRetroativa = item.status === 'ignorada_saldo_inicial';
            
            let bgColor = 'bg-surface border-border hover:border-brand-medium';
            if (isDuplicada) bgColor = 'bg-warning/10 border-warning/30';
            else if (isRetroativa) bgColor = 'bg-blue-500/10 border-blue-500/30';

            const icon = item.tipo === 'receita' ? '<i class="fa-solid fa-arrow-trend-up text-success"></i>' : '<i class="fa-solid fa-arrow-trend-down text-danger"></i>';
            const valorFormatado = parseFloat(item.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

            const alertaDuplicidade = isDuplicada ? `
                <div class="mt-3 p-2 bg-white/50 rounded-[8px] text-[11px] text-text-secondary border border-warning/20 flex gap-2">
                    <i class="fa-solid fa-code-merge mt-0.5 text-warning"></i>
                    <div>
                        <strong class="text-warning">Provável duplicidade com lançamento manual:</strong><br>
                        ${item.transacaoOriginal.desc} (${item.transacaoOriginal.data.split('-').reverse().join('/')})
                    </div>
                </div>
            ` : '';

            const alertaRetroativa = isRetroativa ? `
                <div class="mt-3 p-2 bg-blue-500/10 rounded-[8px] text-[11px] text-text-secondary border border-blue-500/20 flex gap-2">
                    <i class="fa-solid fa-info-circle mt-0.5 text-blue-500"></i>
                    <div>
                        <strong class="text-blue-500">Transação retroativa ignorada:</strong><br>
                        Esta data é anterior ou igual à criação da conta. Provavelmente já compõe o seu saldo inicial.
                    </div>
                </div>
            ` : '';

            let badgeStatus = '<span class="text-[10px] font-bold uppercase tracking-wider text-success">Novo</span>';
            if (isDuplicada) badgeStatus = '<span class="text-[10px] font-bold uppercase tracking-wider text-warning">Ignorado</span>';
            else if (isRetroativa) badgeStatus = '<span class="text-[10px] font-bold uppercase tracking-wider text-blue-500">Retroativo</span>';

            return `
                <div class="p-4 rounded-[12px] border transition-colors ${bgColor} flex flex-col cursor-pointer" onclick="App.toggleSelecaoOFX('${item.idTemp}')">
                    <div class="flex items-center gap-4">
                        <div class="flex-shrink-0">
                            <input type="checkbox" id="check-ofx-${item.idTemp}" ${item.selecionado ? 'checked' : ''} class="w-5 h-5 text-brand-medium rounded focus:ring-brand-medium cursor-pointer" onclick="event.stopPropagation(); App.toggleSelecaoOFX('${item.idTemp}')">
                        </div>
                        <div class="w-10 h-10 rounded-full bg-bg flex items-center justify-center text-lg shadow-sm border border-border shrink-0">
                            ${icon}
                        </div>
                        <div class="flex-1 overflow-hidden">
                            <h4 class="text-sm font-bold text-text-primary truncate" title="${item.desc}">${item.desc}</h4>
                            <p class="text-[10px] text-text-secondary truncate mt-0.5 opacity-70" title="${item.observacao}"><i class="fa-solid fa-circle-info"></i> ${item.observacao}</p>
                            <p class="text-[11px] text-text-secondary font-mono mt-1">${item.data.split('-').reverse().join('/')} <span class="mx-1">•</span> <span class="text-brand-medium">${item.formaPagamento}</span></p>
                        </div>
                        <div class="text-right shrink-0 ml-2">
                            <p class="text-sm font-bold font-mono ${item.tipo === 'receita' ? 'text-success' : 'text-text-primary'}">${valorFormatado}</p>
                            ${badgeStatus}
                        </div>
                    </div>
                    ${alertaDuplicidade}
                    ${alertaRetroativa}
                </div>
            `;
        }).join('');

        container.innerHTML = html;
    },

    toggleSelecaoOFX: (idTemp) => {
        const item = App.viewState.ofxPendente.find(i => i.idTemp === idTemp);
        if (item) {
            item.selecionado = !item.selecionado;
            const checkbox = document.getElementById(`check-ofx-${idTemp}`);
            if (checkbox) checkbox.checked = item.selecionado;
        }
    },

    salvarOFXAprovado: () => {
        const selectBanco = document.getElementById('ofx-banco-alvo-id');
        const bancoId = selectBanco ? selectBanco.value : '';
        const chkSaldo = document.getElementById('ofx-confirmar-saldo');
        
        if (!bancoId) {
            Utils.showToast('Você deve selecionar a Conta Alvo para importar.', 'error');
            return;
        }

        // LÓGICA DE ATUALIZAÇÃO DO SALDO FINAL BASEADO NO EXTRATO
        if (chkSaldo && chkSaldo.checked && App.viewState.ofxPendenteSaldoFinal !== null) {
            const banco = db.bancos.find(b => b.id.toString() === bancoId.toString());
            if (banco) {
                banco.saldo = App.viewState.ofxPendenteSaldoFinal;
                Database.save('bancos');
            }
        }

        const itensParaSalvar = App.viewState.ofxPendente.filter(i => i.selecionado);

        if (itensParaSalvar.length === 0 && (!chkSaldo || !chkSaldo.checked)) {
            Utils.showToast('Nenhum item selecionado e saldo não atualizado.', 'warning');
            return;
        }

        itensParaSalvar.forEach(item => {
            let categoriaInferida = 'Outros';
            const itemDescLimpa = item.desc.toLowerCase();
            
            if (itemDescLimpa.includes('uber') || itemDescLimpa.includes('posto')) categoriaInferida = 'Transporte';
            else if (itemDescLimpa.includes('mercado') || itemDescLimpa.includes('ifood')) categoriaInferida = 'Alimentação';
            else if (itemDescLimpa.includes('salario') || itemDescLimpa.includes('rendimento')) categoriaInferida = 'Salário';

            Database.add('transacoes', {
                id: Date.now() + Math.floor(Math.random() * 1000),
                desc: item.desc,
                valor: item.valor,
                tipo: item.tipo,
                categoria: categoriaInferida,
                bancoId: bancoId,
                isCartao: false,
                formaPagamento: item.formaPagamento || 'Transferência', 
                observacoes: item.observacao,
                data: item.data,
                codigoRef: `OFX-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
                importadoOFX: true 
            });
        });

        Utils.showToast(`${itensParaSalvar.length} transações importadas com sucesso!`, 'success');
        App.closeModal();
        App.scheduleRender(); 
    },

    handleBancoChange: (bancoId) => {
        const formaPgto = document.getElementById('input-forma-pagamento').value;
        App.updateCartaoSelect(bancoId);
        App.checkCartaoVisibility(formaPgto);
    },

    handleFormaPagamentoChange: (formaPgto) => {
        App.checkCartaoVisibility(formaPgto);
    },

    checkCartaoVisibility: (formaPgto) => {
        const divSelecaoCartao = document.getElementById('div-selecao-cartao');
        const divCartaoOptions = document.getElementById('div-cartao-options');
        const divRec = document.getElementById('div-recorrente');
        const btnSimular = document.getElementById('btn-simular-transacao');
        const btnSubmit = document.getElementById('btn-submit-transacao');

        if (formaPgto === 'Cartão de Crédito') {
            divSelecaoCartao.classList.remove('hidden');
            divCartaoOptions.classList.remove('hidden');
            divRec.classList.add('hidden');
            if(btnSimular) { btnSimular.classList.remove('hidden'); btnSimular.classList.add('flex'); }
            if(btnSubmit) { btnSubmit.classList.remove('w-full'); btnSubmit.classList.add('flex-1'); }
            
            const inputRec = document.getElementById('input-recorrente');
            if(inputRec) inputRec.checked = false;
            const divMesesRec = document.getElementById('div-meses-recorrente');
            if(divMesesRec) divMesesRec.classList.add('hidden');
        } else {
            divSelecaoCartao.classList.add('hidden');
            divCartaoOptions.classList.add('hidden');
            divRec.classList.remove('hidden');
            if(btnSimular) { btnSimular.classList.add('hidden'); btnSimular.classList.remove('flex'); }
            if(btnSubmit) { btnSubmit.classList.add('w-full'); btnSubmit.classList.remove('flex-1'); }
            const simContainer = document.getElementById('transacao-simulacao-resultado');
            if(simContainer) { simContainer.innerHTML = ''; simContainer.classList.add('hidden'); }
        }
    },

    setTransactionType: (tipo) => {
        document.getElementById('input-tipo').value = tipo;
        const tabDespesa = document.getElementById('tab-despesa');
        const tabReceita = document.getElementById('tab-receita');
        const btnSubmit = document.getElementById('btn-submit-transacao');
        const isFlex = btnSubmit.classList.contains('flex-1');
        const baseClass = `py-4 text-white font-bold rounded-[12px] transition-colors shadow-soft hover:-translate-y-0.5 text-base shrink-0 ${isFlex ? 'flex-1' : 'w-full'}`;
        
        if (tipo === 'despesa') {
            tabDespesa.className = "flex-1 text-center py-2 bg-surface rounded-[10px] shadow-sm text-danger font-bold text-sm border border-border transition-all flex justify-center items-center gap-2 cursor-pointer";
            tabReceita.className = "flex-1 text-center py-2 text-text-secondary font-medium text-sm hover:text-success transition-all flex justify-center items-center gap-2 cursor-pointer";
            btnSubmit.className = `${baseClass} bg-[#E11D48] hover:bg-rose-700`;
            btnSubmit.innerText = "Adicionar Lançamento";
        } else {
            tabReceita.className = "flex-1 text-center py-2 bg-surface rounded-[10px] shadow-sm text-success font-bold text-sm border border-border transition-all flex justify-center items-center gap-2 cursor-pointer";
            tabDespesa.className = "flex-1 text-center py-2 text-text-secondary font-medium text-sm hover:text-danger transition-all flex justify-center items-center gap-2 cursor-pointer";
            btnSubmit.className = `${baseClass} bg-[#10B981] hover:bg-emerald-600`;
            btnSubmit.innerText = "Adicionar Lançamento";
        }
    },

    openModal: (id, transType = null) => {
        if (transType && id === 'modal-transacao') App.setTransactionType(transType);
        const m = document.getElementById(id);
        if (m) { m.classList.remove('hidden'); m.classList.add('flex'); }
    },

    closeModal: () => {
        App.viewState.selectedTransactions = [];
        App.viewState.ofxPendente = null; 
        App.viewState.rawOfxString = null;
        
        document.querySelectorAll('div[id^="modal-"]').forEach(m => {
            m.classList.add('hidden'); m.classList.remove('flex');
        });
        
        App.viewState.activeCardId = null;
        
        ['transacao-simulacao-resultado', 'dc-simulacao-resultado', 'simulador-resultado'].forEach(id => {
            const el = document.getElementById(id); if(el) { el.innerHTML = ''; el.classList.add('hidden'); }
        });
        
        document.querySelectorAll('form').forEach(form => form.reset());
        
        const hoje = new Date().toISOString().split('T')[0];
        ['input-data-trans', 'dc-data', 'simulador-data', 'agendamento-data', 'edit-data'].forEach(id => {
            const el = document.getElementById(id);
            if(el) el.value = hoje;
        });
        
        const inputRec = document.getElementById('input-recorrente');
        if(inputRec) inputRec.checked = false;
        const divMesesRec = document.getElementById('div-meses-recorrente');
        if(divMesesRec) divMesesRec.classList.add('hidden');
        
        const smartBadge = document.getElementById('smart-category-badge');
        if(smartBadge) { smartBadge.classList.add('hidden'); smartBadge.classList.remove('flex'); }

        const divSelecaoCartao = document.getElementById('div-selecao-cartao');
        const divCartaoOptions = document.getElementById('div-cartao-options');
        const divRecMain = document.getElementById('div-recorrente');
        if(divSelecaoCartao) divSelecaoCartao.classList.add('hidden');
        if(divCartaoOptions) divCartaoOptions.classList.add('hidden');
        if(divRecMain) divRecMain.classList.remove('hidden');

        const editForm = document.querySelector('[data-submit="editarTransacao"]');
        if(editForm) {
            const inputs = editForm.querySelectorAll('input:not([type="hidden"]), select');
            inputs.forEach(inp => {
                inp.disabled = true;
                inp.classList.add('bg-bg', 'cursor-not-allowed', 'opacity-70');
            });
            const btnSaveEdit = document.getElementById('btn-save-edit');
            if(btnSaveEdit) btnSaveEdit.classList.add('hidden');
            const btnUnlockEdit = document.getElementById('btn-unlock-edit');
            if(btnUnlockEdit) btnUnlockEdit.classList.remove('hidden');
        }
    },

    openEditModal: (id) => {
        const t = db.transacoes.find(x => x.id.toString() === id.toString());
        if(!t) return;
        
        document.getElementById('edit-id').value = t.id;
        document.getElementById('edit-desc').value = t.desc;
        document.getElementById('edit-valor').value = t.valor;
        document.getElementById('edit-data').value = t.data || new Date(t.id).toISOString().split('T')[0];
        
        const catSelect = document.getElementById('edit-categoria');
        catSelect.innerHTML = db.categorias.map(c => `<option value="${Utils.escapeHTML(c.nome)}" ${t.categoria === c.nome ? 'selected' : ''}>${Utils.escapeHTML(c.nome)}</option>`).join('');
        
        const contSelect = document.getElementById('edit-contato');
        if(contSelect) {
            contSelect.innerHTML = '<option value="">Nenhum</option>' + 
                db.contatos.map(c => `<option value="${c.id}" ${t.contatoId === c.id ? 'selected' : ''}>${Utils.escapeHTML(c.nome)} - ${Utils.escapeHTML(c.documento || 'Sem doc')}</option>`).join('');
        }
        
        const txId = t.codigoRef || `TX-${t.id.toString(36).substring(0,6).toUpperCase()}`;
        document.getElementById('edit-codigo-ref').innerText = `#${txId}`;
        
        App.openModal('modal-editar-transacao');
    },

    toggleEditLock: () => {
        const form = document.querySelector('[data-submit="editarTransacao"]');
        const inputs = form.querySelectorAll('input:not([type="hidden"]), select');
        
        inputs.forEach(inp => {
            inp.disabled = false;
            inp.classList.remove('bg-bg', 'cursor-not-allowed', 'opacity-70');
        });
        
        document.getElementById('btn-save-edit').classList.remove('hidden');
        document.getElementById('btn-save-edit').classList.add('flex');
        document.getElementById('btn-unlock-edit').classList.add('hidden');
        document.getElementById('edit-desc').focus();
    },

    openDepositModal: (id, nome) => {
        document.getElementById('deposito-meta-id').value = id;
        document.getElementById('deposito-meta-nome').innerText = nome;
        App.openModal('modal-depositar-meta');
    },

    exportBackup: (isAuto = false) => {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(db));
        const dlAnchorElem = document.createElement('a');
        dlAnchorElem.setAttribute("href", dataStr);
        dlAnchorElem.setAttribute("download", `nuvora_backup_${new Date().toISOString().split('T')[0]}.json`);
        dlAnchorElem.click();
        if(isAuto) localStorage.setItem('nuvora_last_backup', new Date().toISOString().split('T')[0]);
    },

    importBackup: (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedDB = JSON.parse(e.target.result);
                collections.forEach(c => {
                    if (importedDB[c]) {
                        db[c] = importedDB[c];
                        localStorage.setItem('nexx_fin_v8_pro_' + c, JSON.stringify(db[c]));
                    }
                });
                Utils.showToast('Backup restaurado com sucesso!', 'success');
                setTimeout(() => window.location.reload(), 1000);
            } catch (err) {
                Utils.showToast('Erro ao importar arquivo. Formato inválido.', 'error');
            }
        };
        reader.readAsText(file);
    }
};

window.App = App;

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', App.init);
} else {
    App.init();
}