import { db, Database } from './db.js';
import { Utils } from './utils.js';
import { App } from './app.js';

export const Controllers = {
    submitTransacao: (e) => {
        e.preventDefault();
        const tipo = document.getElementById('input-tipo').value;
        const valorRaw = document.getElementById('input-valor').value;
        if (!valorRaw) { Utils.showToast('Introduza um valor válido.', 'error'); return; }
        
        const valor = parseFloat(valorRaw);
        const desc = document.getElementById('input-desc').value;
        const data = document.getElementById('input-data-trans').value;
        const categoria = document.getElementById('input-categoria').value;
        
        const bancoIdSelect = document.getElementById('input-banco-trans').value;
        const bancoId = parseInt(bancoIdSelect);
        if (!bancoId) { Utils.showToast('Selecione uma conta bancária.', 'error'); return; }
        
        const formaPagamento = document.getElementById('input-forma-pagamento').value;
        const isCartao = formaPagamento === 'Cartão de Crédito';
        
        const contatoIdRaw = document.getElementById('input-contato').value;
        const contatoId = contatoIdRaw ? parseInt(contatoIdRaw) : null;

        const isRecorrente = document.getElementById('input-recorrente').checked;
        const parcelasRecorrentes = parseInt(document.getElementById('input-meses-recorrente').value) || 1;

        if (isCartao) {
            const cartaoIdSelect = document.getElementById('input-cartao-trans').value;
            const cartaoId = parseInt(cartaoIdSelect);
            if (!cartaoId) { Utils.showToast('Selecione um cartão de crédito válido.', 'error'); return; }

            const parcelas = parseInt(document.getElementById('input-parcelas-trans').value) || 1;
            const jurosStr = document.getElementById('input-juros-trans').value;
            const juros = jurosStr ? parseFloat(jurosStr) : 0;
            
            let valorTotal = valor;
            if (parcelas > 1 && juros > 0) {
                const taxa = juros / 100;
                valorTotal = valor * (taxa / (1 - Math.pow(1 + taxa, -parcelas))) * parcelas;
            }

            Database.addCardExpense({
                desc, total: valorTotal, parcelas, cartaoId: cartaoId, categoria, data, contatoId
            });
            Utils.showToast(`Despesa lançada no cartão em ${parcelas}x!`, 'success');
        } else {
            if (isRecorrente) {
                const valorParcela = Math.round((valor / parcelasRecorrentes) * 100) / 100;
                const diferenca = parseFloat((valor - (valorParcela * parcelasRecorrentes)).toFixed(2));
                const valorPrimeira = parseFloat((valorParcela + diferenca).toFixed(2));

                const novaTransacao = {
                    id: Date.now(),
                    desc: desc + (parcelasRecorrentes > 1 ? ` (1/${parcelasRecorrentes})` : ''), 
                    valor: valorPrimeira, 
                    tipo, categoria, bancoId,
                    isCartao: false,
                    formaPagamento: formaPagamento || 'Não informada',
                    data,
                    parcelaAtual: 1, totalParcelas: parcelasRecorrentes,
                    recorrente: true,
                    contatoId
                };
                Database.add('transacoes', novaTransacao);

                const dataOriginal = new Date(data + 'T12:00:00');
                const diaOriginal = dataOriginal.getDate();
                
                for (let i = 1; i < parcelasRecorrentes; i++) {
                    let dataParcela = new Date(dataOriginal);
                    dataParcela.setMonth(dataOriginal.getMonth() + i);
                    if (dataParcela.getDate() !== diaOriginal) dataParcela.setDate(0); 

                    Database.add('agendamentos', {
                        id: Date.now() + i,
                        desc: desc + ` (${i + 1}/${parcelasRecorrentes})`,
                        valor: valorParcela,
                        dataVencimento: dataParcela.toISOString().split('T')[0],
                        categoria: categoria,
                        tipo: tipo, 
                        status: 'pendente',
                        bancoId: bancoId
                    });
                }
                Utils.showToast(`${tipo === 'receita' ? 'Receita' : 'Despesa'} registada e agendada para os próximos ${parcelasRecorrentes - 1} meses!`, 'success');
            } else {
                Database.add('transacoes', {
                    id: Date.now(),
                    desc, valor, tipo, categoria, bancoId,
                    isCartao: false,
                    formaPagamento: formaPagamento || 'Não informada',
                    data,
                    parcelaAtual: 1, totalParcelas: 1,
                    recorrente: false,
                    contatoId
                });
                Utils.showToast(`${tipo === 'receita' ? 'Receita' : 'Despesa'} adicionada com sucesso!`, 'success');
            }
        }
        
        App.closeModal();
    },

    submitAgendamento: (e) => {
        e.preventDefault();
        const tipo = document.getElementById('agendamento-tipo').value;
        const desc = document.getElementById('agendamento-desc').value;
        const valor = parseFloat(document.getElementById('agendamento-valor').value);
        const dataVencimento = document.getElementById('agendamento-data').value;
        const categoria = document.getElementById('agendamento-categoria').value;
        
        const bancoIdRaw = document.getElementById('agendamento-banco')?.value;
        const bancoId = bancoIdRaw ? parseInt(bancoIdRaw) : (db.bancos.length > 0 ? db.bancos[0].id : null);
        
        Database.add('agendamentos', {
            id: Date.now(),
            desc, valor, dataVencimento, categoria, tipo,
            status: 'pendente',
            bancoId: bancoId
        });
        
        Utils.showToast('Conta agendada com sucesso!', 'success');
        App.closeModal();
        if (App.currentPage === 'Agendamentos') App.scheduleRender();
    },

    submitDespesaCartao: (e) => {
        e.preventDefault();
        const cartaoId = parseInt(document.getElementById('dc-cartao-id').value);
        const desc = document.getElementById('dc-desc').value;
        const valorBase = parseFloat(document.getElementById('dc-valor').value);
        const parcelas = parseInt(document.getElementById('dc-parcelas').value);
        const jurosStr = document.getElementById('dc-juros').value;
        const juros = jurosStr ? parseFloat(jurosStr) : 0;
        const categoria = document.getElementById('dc-categoria').value;
        const data = document.getElementById('dc-data').value;

        let valorTotal = valorBase;
        if (parcelas > 1 && juros > 0) {
            const taxa = juros / 100;
            const pmt = valorBase * (taxa / (1 - Math.pow(1 + taxa, -parcelas)));
            valorTotal = pmt * parcelas;
        }

        Database.addCardExpense({
            desc, total: valorTotal, parcelas, cartaoId, categoria, data, contatoId: null
        });
        Utils.showToast(`Compra lançada em ${parcelas}x!`, 'success');
        App.closeModal();
    },

    submitEditTransaction: (e) => {
        e.preventDefault();
        const id = document.getElementById('edit-id').value;
        const desc = document.getElementById('edit-desc').value;
        const valor = parseFloat(document.getElementById('edit-valor').value);
        const data = document.getElementById('edit-data').value;
        const categoria = document.getElementById('edit-categoria').value;
        const contatoIdRaw = document.getElementById('edit-contato').value;
        const contatoId = contatoIdRaw ? parseInt(contatoIdRaw) : null;

        if(Database.updateTransaction(id, { desc, valor, data, categoria, contatoId })) {
            Utils.showToast('Transação atualizada!', 'success');
            App.closeModal();
        } else {
            Utils.showToast('Erro ao atualizar.', 'error');
        }
    },

    submitBanco: (e) => {
        e.preventDefault();
        const instElement = document.getElementById('banco-instituicao');
        const instituicao = instElement ? instElement.value : 'Outro';
        const nome = document.getElementById('banco-nome').value;
        const saldo = parseFloat(document.getElementById('banco-saldo').value);
        
        const bankColors = {
            'Nubank': '#8A05BE', 
            'Itaú': '#EC7000', 
            'Inter': '#FF7A00', 
            'Santander': '#CC0000',
            'Bradesco': '#CC092F', 
            'Banco do Brasil': '#003DA5', 
            'C6 Bank': '#242424', 
            'Caixa': '#005CA9'
        };
        const cor = bankColors[instituicao] || 'var(--c-brand-deep)';

        Database.add('bancos', { 
            id: Date.now(), 
            nome, 
            saldo, 
            instituicao, 
            cor,
            dataCriacao: new Date().toISOString().split('T')[0] // Data âncora para o saldo inicial
        });
        
        Utils.showToast('Conta criada com sucesso!', 'success');
        App.closeModal();
        App.updateBankSelect();
    },

    submitCartao: (e) => {
        e.preventDefault();
        const bancoId = parseInt(document.getElementById('cartao-bancoId').value);
        const modeloElement = document.getElementById('cartao-modelo');
        const modelo = modeloElement ? modeloElement.value : 'custom';
        const nome = document.getElementById('cartao-nome').value;
        const limite = parseFloat(document.getElementById('cartao-limite').value);
        const fechamento = parseInt(document.getElementById('cartao-dia-fech').value);
        const vencimento = parseInt(document.getElementById('cartao-dia-venc').value);
        
        let cor = null;
        if (modelo === 'Nubank Ultravioleta') {
            cor = '#111111';
        } else if (modelo !== 'custom') {
            const bankColors = {
                'Nubank': '#8A05BE', 
                'Itaú': '#EC7000', 
                'Inter': '#FF7A00', 
                'Santander': '#CC0000',
                'Bradesco': '#CC092F', 
                'Banco do Brasil': '#003DA5', 
                'C6 Bank': '#242424', 
                'Caixa': '#005CA9'
            };
            cor = bankColors[modelo] || null;
        }

        if (!cor) {
            const bancoRelacionado = db.bancos.find(b => b.id === bancoId);
            if (bancoRelacionado && bancoRelacionado.cor) {
                cor = bancoRelacionado.cor;
            } else {
                cor = 'var(--c-brand-deep)';
            }
        }

        Database.add('cartoes', { id: Date.now(), bancoId, modelo, nome, limite, fechamento, vencimento, cor });
        Utils.showToast('Cartão adicionado com sucesso!', 'success');
        App.closeModal();
        App.updateBankSelect();
    },

    submitMeta: (e) => {
        e.preventDefault();
        const nome = document.getElementById('meta-nome').value;
        const data = document.getElementById('meta-data').value;
        const alvo = parseFloat(document.getElementById('meta-alvo').value);
        const atual = parseFloat(document.getElementById('meta-atual').value);
        
        Database.add('metas', { id: Date.now(), nome, data, alvo, atual });
        Utils.showToast('Meta criada com sucesso!', 'success');
        App.closeModal();
    },

    submitDepositoMeta: (e) => {
        e.preventDefault();
        const id = parseInt(document.getElementById('deposito-meta-id').value);
        const valor = parseFloat(document.getElementById('deposito-meta-valor').value);
        
        const bancoIdRaw = document.getElementById('deposito-meta-banco')?.value;
        const bancoId = bancoIdRaw ? parseInt(bancoIdRaw) : (db.bancos.length > 0 ? db.bancos[0].id : null);
        
        Database.depositGoal(id, valor);
        
        Database.add('transacoes', {
            id: Date.now(),
            desc: `Depósito: ${document.getElementById('deposito-meta-nome').innerText}`,
            valor: valor,
            tipo: 'despesa',
            categoria: 'Investimentos',
            bancoId: bancoId,
            isCartao: false,
            data: new Date().toISOString().split('T')[0]
        });
        
        Utils.showToast(`Guardou ${Utils.formatMoney(valor)}!`, 'success');
        App.closeModal();
    },

    submitOrcamento: (e) => {
        e.preventDefault();
        const categoria = document.getElementById('orcamento-categoria').value;
        const limite = parseFloat(document.getElementById('orcamento-valor').value);
        Database.updateBudget(categoria, limite);
        Utils.showToast('Orçamento definido com sucesso!', 'success');
        App.closeModal();
    },

    submitCategoria: (e) => {
        e.preventDefault();
        const nome = document.getElementById('nova-categoria-nome').value;
        const icone = document.getElementById('nova-categoria-icone').value;
        const cor = document.getElementById('nova-categoria-cor').value || '#3B82F6';
        
        if (Database.add('categorias', { id: 'cat_' + Date.now(), nome, icone, cor })) {
            Utils.showToast('Categoria adicionada!', 'success');
            App.updateCategorySelects();
            App.closeModal();
            App.scheduleRender();
        } else {
            Utils.showToast('Esta categoria já existe.', 'error');
        }
    },

    submitContato: (e) => {
        e.preventDefault();
        const nome = document.getElementById('contato-nome').value;
        const documento = document.getElementById('contato-documento').value;
        
        Database.add('contatos', { id: Date.now(), nome, documento });
        Utils.showToast('Contato salvo com sucesso!', 'success');
        App.updateContatoSelect();
        App.closeModal();
    },
    
    submitUsuario: (e) => {
        e.preventDefault();
        const nome = document.getElementById('input-usuario-nome').value;
        const subtitulo = document.getElementById('input-usuario-subtitulo').value;
        
        Database.updateUser({ nome, subtitulo });
        
        Utils.showToast('Perfil atualizado com sucesso!', 'success');
    },

    processarFotoPerfil: (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (file.size > 2 * 1024 * 1024) { 
            Utils.showToast('A imagem deve ter no máximo 2MB.', 'error');
            return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
            const base64String = event.target.result;
            Database.updateUser({ fotoUrl: base64String });
            Utils.showToast('Foto de perfil atualizada!', 'success');
            
            App.scheduleRender();
        };
        reader.readAsDataURL(file);
    },

    submitChatAnora: (e) => {
        e.preventDefault();
        const inputEl = document.getElementById('chat-anora-input');
        const msg = inputEl.value.trim();
        if(!msg) return;

        const container = document.getElementById('chat-anora-messages');
        
        container.innerHTML += `
        <div class="flex gap-3 max-w-[85%] ml-auto justify-end">
            <div class="bg-brand-medium text-white p-3.5 rounded-[16px] rounded-tr-none shadow-sm text-sm leading-relaxed">
                ${Utils.escapeHTML(msg)}
            </div>
            <img src="${db.usuario?.fotoUrl || 'assets/perfil.png'}" class="w-8 h-8 rounded-full shadow-sm shrink-0 object-cover">
        </div>`;
        
        inputEl.value = '';
        container.scrollTop = container.scrollHeight;

        setTimeout(() => {
            container.innerHTML += `
            <div class="flex gap-3 max-w-[85%]">
                <img src="assets/anora.png" class="w-8 h-8 rounded-full shadow-sm shrink-0 object-cover">
                <div class="bg-surface border border-border p-3.5 rounded-[16px] rounded-tl-none shadow-sm text-sm text-text-primary leading-relaxed">
                    Entendido! Como sou um protótipo local no seu navegador, ainda não tenho acesso a modelos externos para te responder diretamente. Mas estou a registar o seu interesse!
                </div>
            </div>`;
            container.scrollTop = container.scrollHeight;
        }, 1500);
    },

    delete: (col, id) => {
        if (confirm('Tem certeza que deseja apagar este registo?')) {
            Database.remove(col, id);
            Utils.showToast('Registo apagado.', 'success');
            if (col === 'bancos' || col === 'cartoes') App.updateBankSelect();
            if (col === 'categorias') {
                App.updateCategorySelects();
                App.scheduleRender();
            }
            if (col === 'contatos') App.updateContatoSelect();
        }
    },

    deleteExpense: (id) => {
        if (confirm('Atenção: Ao apagar, se esta for uma compra parcelada de cartão, TODAS as parcelas do mesmo grupo serão apagadas. Confirma?')) {
            const target = db.transacoes.find(t => t.id.toString() === id.toString());
            if (target && target.isCartao && target.grupoId) {
                const groupIds = db.transacoes.filter(t => t.grupoId === target.grupoId).map(t => t.id);
                Database.removeMultiple('transacoes', groupIds);
            } else {
                Database.remove('transacoes', id);
            }
            Utils.showToast('Transação apagada com sucesso.', 'success');
        }
    },
    
    deleteSelectedTransactions: () => {
        if(App.viewState.selectedTransactions.length === 0) return;
        if(confirm(`Tem certeza que deseja apagar as ${App.viewState.selectedTransactions.length} transações selecionadas?`)) {
            Database.removeMultiple('transacoes', App.viewState.selectedTransactions);
            App.viewState.selectedTransactions = [];
            Utils.showToast('Transações apagadas.', 'success');
            if(App.currentPage === 'Dashboard') {
                if(document.getElementById('modal-fatura-detalhes').classList.contains('flex')) {
                    App.renderInvoiceModal();
                } else {
                    App.scheduleRender();
                }
            } else {
                App.scheduleRender();
            }
        }
    },

    simularDespesaCartao: () => {
        const valorBaseRaw = document.getElementById('dc-valor').value;
        const parcelasRaw = document.getElementById('dc-parcelas').value;
        if(!valorBaseRaw || !parcelasRaw) { Utils.showToast('Preencha valor e parcelas para simular.', 'error'); return; }
        
        const valorBase = parseFloat(valorBaseRaw);
        const parcelas = parseInt(parcelasRaw);
        const jurosStr = document.getElementById('dc-juros').value;
        const juros = jurosStr ? parseFloat(jurosStr) : 0;
        
        let html = '';
        if(parcelas === 1 || juros === 0) {
            html = `<div class="bg-surface border border-border p-3 rounded-[12px] text-center"><p class="text-[10px] text-text-secondary uppercase tracking-wider mb-1">Total a pagar</p><p class="text-lg font-bold text-text-primary font-mono">${Utils.formatMoney(valorBase)}</p><p class="text-xs text-text-secondary mt-1">${parcelas}x de ${Utils.formatMoney(valorBase/parcelas)} sem juros.</p></div>`;
        } else {
            const taxa = juros / 100;
            const pmt = valorBase * (taxa / (1 - Math.pow(1 + taxa, -parcelas)));
            const total = pmt * parcelas;
            html = `<div class="bg-surface border border-border p-3 rounded-[12px] text-center"><p class="text-[10px] text-text-secondary uppercase tracking-wider mb-1">Total com juros (${juros}% a.m.)</p><p class="text-lg font-bold text-danger font-mono">${Utils.formatMoney(total)}</p><p class="text-xs text-text-secondary mt-1">${parcelas}x de ${Utils.formatMoney(pmt)}</p></div>`;
        }
        
        const container = document.getElementById('dc-simulacao-resultado');
        container.innerHTML = html;
        container.classList.remove('hidden');
    },

    simularTransacaoGeral: () => {
        const formaPgto = document.getElementById('input-forma-pagamento').value;
        if (formaPgto !== 'Cartão de Crédito') return;

        const valorRaw = document.getElementById('input-valor').value;
        const parcelasRaw = document.getElementById('input-parcelas-trans').value;
        if(!valorRaw || !parcelasRaw) { Utils.showToast('Preencha o valor principal da transação acima.', 'error'); return; }
        
        const valorBase = parseFloat(valorRaw);
        const parcelas = parseInt(parcelasRaw);
        const jurosStr = document.getElementById('input-juros-trans').value;
        const juros = jurosStr ? parseFloat(jurosStr) : 0;
        
        let html = '';
        if(parcelas === 1 || juros === 0) {
            html = `<div class="bg-surface border border-border p-3 rounded-[12px] text-center"><p class="text-[10px] text-text-secondary uppercase tracking-wider mb-1">Total a pagar</p><p class="text-lg font-bold text-text-primary font-mono">${Utils.formatMoney(valorBase)}</p><p class="text-xs text-text-secondary mt-1">${parcelas}x de ${Utils.formatMoney(valorBase/parcelas)} sem juros.</p></div>`;
        } else {
            const taxa = juros / 100;
            const pmt = valorBase * (taxa / (1 - Math.pow(1 + taxa, -parcelas)));
            const total = pmt * parcelas;
            html = `<div class="bg-surface border border-border p-3 rounded-[12px] text-center"><p class="text-[10px] text-text-secondary uppercase tracking-wider mb-1">Total com juros (${juros}% a.m.)</p><p class="text-lg font-bold text-danger font-mono">${Utils.formatMoney(total)}</p><p class="text-xs text-text-secondary mt-1">${parcelas}x de ${Utils.formatMoney(pmt)}</p></div>`;
        }
        
        const container = document.getElementById('transacao-simulacao-resultado');
        container.innerHTML = html;
        container.classList.remove('hidden');
    },

    simularCompraRapida: () => {
        const valor = parseFloat(document.getElementById('simulador-valor').value);
        const parcelas = parseInt(document.getElementById('simulador-parcelas').value);
        const jurosStr = document.getElementById('simulador-juros').value;
        const juros = jurosStr ? parseFloat(jurosStr) : 0;
        
        let html = '';
        if(parcelas === 1 || juros === 0) {
            html = `<div class="bg-bg border border-border p-4 rounded-[12px] text-center"><p class="text-xs font-bold text-text-secondary uppercase tracking-wider mb-2">Resultado da Simulação</p><h3 class="text-2xl font-bold text-text-primary font-mono">${Utils.formatMoney(valor)}</h3><p class="text-sm text-text-secondary mt-2">${parcelas}x de ${Utils.formatMoney(valor/parcelas)} sem juros.</p></div>`;
        } else {
            const taxa = juros / 100;
            const pmt = valor * (taxa / (1 - Math.pow(1 + taxa, -parcelas)));
            const total = pmt * parcelas;
            const dif = total - valor;
            html = `<div class="bg-bg border border-border p-4 rounded-[12px] text-center"><p class="text-xs font-bold text-text-secondary uppercase tracking-wider mb-2">Resultado com Juros (${juros}% a.m.)</p><h3 class="text-2xl font-bold text-danger font-mono">${Utils.formatMoney(total)}</h3><p class="text-sm text-text-secondary mt-2 mb-1">${parcelas}x de <strong class="text-text-primary">${Utils.formatMoney(pmt)}</strong></p><p class="text-xs text-text-secondary">Pagas mais <strong class="text-danger">${Utils.formatMoney(dif)}</strong> só em juros.</p></div>`;
        }
        
        const container = document.getElementById('simulador-resultado');
        container.innerHTML = html;
        container.classList.remove('hidden');
    }
};