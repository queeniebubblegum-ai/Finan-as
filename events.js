import { Utils } from './utils.js';
import { Controllers } from './controllers.js';
import { App } from './app.js';
import { db } from './db.js';

export const EventManager = {
    setup: () => {
        const actionsMap = {
            'navigate': (btn) => App.navigate(btn.getAttribute('data-payload')),
            'openModal': (btn) => App.openModal(btn.getAttribute('data-modal'), btn.getAttribute('data-type')),
            'closeModal': () => App.closeModal(),
            'delete': (btn) => Controllers.delete(btn.getAttribute('data-col'), btn.getAttribute('data-id')),
            'deleteExpense': (btn) => Controllers.deleteExpense(btn.getAttribute('data-id')),
            'deleteSelectedTx': () => Controllers.deleteSelectedTransactions(),
            'openEditModal': (btn) => App.openEditModal(btn.getAttribute('data-id')), 
            'toggleEditLock': () => App.toggleEditLock(), 
            'openDepositModal': (btn) => App.openDepositModal(btn.getAttribute('data-id'), btn.getAttribute('data-nome')),
            'openInvoiceDetails': (btn) => App.openInvoiceDetails(parseInt(btn.getAttribute('data-id'))),
            'closeInvoiceDetails': () => App.closeInvoiceDetails(),
            'openCardExpenseModal': (btn) => App.openCardExpenseModal(btn.getAttribute('data-id'), btn.getAttribute('data-nome')),
            'setDashboardPeriod': (btn) => App.setDashboardPeriod(btn.getAttribute('data-payload')),
            'changeMonth': (btn) => App.changeMonth(btn.getAttribute('data-type'), parseInt(btn.getAttribute('data-dir'))),
            'setReportTab': (btn) => App.setReportTab(btn.getAttribute('data-payload')),
            'exportPDF': () => App.exportToPDF(),
            'clearFilters': () => App.clearFilters(),
            'setTransactionType': (btn) => App.setTransactionType(btn.getAttribute('data-payload')),
            'setTxPage': (btn) => {
                if(!btn.hasAttribute('disabled')) {
                    App.setTxPage(btn.getAttribute('data-payload'));
                }
            },
            'simularDespesaCartao': () => Controllers.simularDespesaCartao(),
            'simularTransacaoGeral': () => Controllers.simularTransacaoGeral(),
            'salvarOFXAprovado': () => App.salvarOFXAprovado(),
            'iniciarImportacaoOFX': (btn) => App.iniciarImportacaoOFX(btn.getAttribute('data-banco-id')),
            'silenciarAnora': () => {
                Utils.showToast('Alertas da Anora silenciados por 24 horas.', 'success');
                document.getElementById('anora-menu').classList.add('hidden');
            }
        };

        const handleSearchInput = Utils.debounce((val) => {
            App.setFilter('desc', val);
        }, 300);

        document.body.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-action]');
            
            const anoraMenu = document.getElementById('anora-menu');
            const anoraWrapper = e.target.closest('.anora-wrapper');
            if (anoraMenu && !anoraMenu.classList.contains('hidden') && !anoraWrapper) {
                anoraMenu.classList.add('hidden');
            }

            if (!btn) return;
            const action = btn.getAttribute('data-action');
            if (actionsMap[action]) {
                actionsMap[action](btn);
            }
        });

        document.body.addEventListener('change', (e) => {
            if (e.target.matches('[data-change="setFilter"]')) {
                App.setFilter(e.target.getAttribute('data-filter-key'), e.target.value);
            } else if (e.target.matches('[data-change="setReportPeriod"]')) {
                App.setReportPeriod(e.target.value);
            } else if (e.target.matches('[data-change="handleBancoChange"]')) {
                App.handleBancoChange(e.target.value);
            } else if (e.target.matches('[data-change="handleFormaPagamentoChange"]')) {
                App.handleFormaPagamentoChange(e.target.value);
            } else if (e.target.matches('[data-change="handleCartaoBancoChange"]')) {
                const bancoId = parseInt(e.target.value);
                const banco = db.bancos.find(b => b.id === bancoId);
                if(banco) {
                    const modeloSelect = document.getElementById('cartao-modelo');
                    const nomeInput = document.getElementById('cartao-nome');
                    if(modeloSelect && banco.instituicao && banco.instituicao !== 'Outro') {
                        let found = false;
                        Array.from(modeloSelect.options).forEach(opt => {
                            if(opt.value === banco.instituicao) {
                                modeloSelect.value = banco.instituicao;
                                found = true;
                            }
                        });
                        if(!found) modeloSelect.value = 'custom';
                        
                        if (modeloSelect.value !== 'custom') {
                            nomeInput.value = modeloSelect.options[modeloSelect.selectedIndex].text;
                        } else {
                            nomeInput.value = '';
                        }
                    }
                }
            } else if (e.target.matches('[data-change="handleCartaoModelo"]')) {
                const nomeInput = document.getElementById('cartao-nome');
                if(e.target.value !== 'custom') {
                    nomeInput.value = e.target.options[e.target.selectedIndex].text;
                } else {
                    nomeInput.value = '';
                    nomeInput.focus();
                }
            } else if (e.target.matches('[data-change="toggleRecorrente"]')) {
                const divMeses = document.getElementById('div-meses-recorrente');
                if (e.target.checked) divMeses.classList.remove('hidden');
                else divMeses.classList.add('hidden');
            } else if (e.target.matches('[data-change="toggleSelectTx"]')) {
                const id = e.target.value;
                if (e.target.checked) {
                    App.viewState.selectedTransactions = [...App.viewState.selectedTransactions, id];
                } else {
                    App.viewState.selectedTransactions = App.viewState.selectedTransactions.filter(x => x !== id);
                }
            } else if (e.target.matches('[data-change="toggleSelectAllTx"]')) {
                const checkboxes = document.querySelectorAll('input[data-change="toggleSelectTx"]');
                const ids = Array.from(checkboxes).map(cb => cb.value);
                if (e.target.checked) {
                    App.viewState.selectedTransactions = Array.from(new Set([...App.viewState.selectedTransactions, ...ids]));
                } else {
                    App.viewState.selectedTransactions = App.viewState.selectedTransactions.filter(id => !ids.includes(id));
                }
            } else if (e.target.id === 'backup-input') {
                App.importBackup(e);
            } else if (e.target.matches('[data-change="processarFotoPerfil"]')) {
                Controllers.processarFotoPerfil(e);
            } else if (e.target.matches('[data-change="changeAnoraRigor"]')) {
                Utils.showToast(`Modo da Anora alterado para: ${e.target.value}.`, 'success');
            } else if (e.target.matches('[data-change="setDashboardDate"]')) {
                const val = e.target.value;
                if (val) {
                    App.setDashboardPeriod(val);
                } else {
                    App.setDashboardPeriod('este_mes');
                }
            } else if (e.target.matches('[data-change="handleOFXUpload"]')) {
                App.handleOFXUpload(e);
            } else if (e.target.matches('[data-change="changeTxPerPage"]')) {
                App.setTxPerPage(e.target.value);
            } else if (e.target.matches('[data-change="handleOfxBancoChange"]')) {
                App.handleOfxBancoChange(e.target.value);
            }
        });

        document.body.addEventListener('submit', (e) => {
            if (e.target.matches('[data-submit="transacao"]')) { Controllers.submitTransacao(e); }
            else if (e.target.matches('[data-submit="agendamento"]')) { Controllers.submitAgendamento(e); }
            else if (e.target.matches('[data-submit="despesaCartao"]')) { Controllers.submitDespesaCartao(e); }
            else if (e.target.matches('[data-submit="editarTransacao"]')) { Controllers.submitEditTransaction(e); }
            else if (e.target.matches('[data-submit="banco"]')) { Controllers.submitBanco(e); }
            else if (e.target.matches('[data-submit="cartao"]')) { Controllers.submitCartao(e); }
            else if (e.target.matches('[data-submit="meta"]')) { Controllers.submitMeta(e); }
            else if (e.target.matches('[data-submit="depositoMeta"]')) { Controllers.submitDepositoMeta(e); }
            else if (e.target.matches('[data-submit="orcamento"]')) { Controllers.submitOrcamento(e); }
            else if (e.target.matches('[data-submit="categoria"]')) { Controllers.submitCategoria(e); }
            else if (e.target.matches('[data-submit="contato"]')) { Controllers.submitContato(e); }
            else if (e.target.matches('[data-submit="usuario"]')) { Controllers.submitUsuario(e); }
            else if (e.target.matches('[data-submit="simulador"]')) { e.preventDefault(); Controllers.simularCompraRapida(); }
            else if (e.target.matches('[data-submit="chatAnora"]')) { Controllers.submitChatAnora(e); }
        });

        document.body.addEventListener('input', (e) => {
            if (e.target.matches('[data-input="setFilterDesc"]')) { 
                handleSearchInput(e.target.value); 
            }
        });
    }
};