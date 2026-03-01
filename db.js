const DB_PREFIX = 'nexx_fin_v8_pro_';

const initialDB = {
    usuario: {
        nome: '',
        subtitulo: '',
        fotoUrl: 'assets/perfil.png',
        objetivoPrincipal: '',
        rendaMensalMedia: '',
        limiteCartaoGlobal: ''
    },
    transacoes: [],
    bancos: [], 
    cartoes: [], 
    metas: [],
    orcamentos: [],
    notificacoes: [],
    agendamentos: [], 
    categorias: [
        { id: 'cat_1', nome: 'Alimentação', icone: 'fa-utensils', cor: '#F97316' },
        { id: 'cat_2', nome: 'Moradia', icone: 'fa-house', cor: '#8B5CF6' },
        { id: 'cat_3', nome: 'Transporte', icone: 'fa-car', cor: '#3B82F6' },
        { id: 'cat_4', nome: 'Lazer', icone: 'fa-gamepad', cor: '#EC4899' },
        { id: 'cat_5', nome: 'Saúde', icone: 'fa-heart-pulse', cor: '#F43F5E' },
        { id: 'cat_6', nome: 'Salário', icone: 'fa-money-bill-wave', cor: '#10B981' },
        { id: 'cat_7', nome: 'Serviços', icone: 'fa-bolt', cor: '#06B6D4' },
        { id: 'cat_8', nome: 'Educação', icone: 'fa-graduation-cap', cor: '#6366F1' },
        { id: 'cat_9', nome: 'Compras', icone: 'fa-bag-shopping', cor: '#F59E0B' }
    ],
    configNotificacoes: {
        contasAtivo: true, contasDias: 3,
        orcamentoAtivo: true, orcamentoPct: 80,
        metasAtivo: true
    },
    contatos: [],
    historicoMentoria: []
};

export let db = {};
export const collections = Object.keys(initialDB);

let Cache = {
    transacoesPorMes: null
};

const clearCache = () => {
    Cache.transacoesPorMes = null;
};

const buildMonthlyCache = () => {
    Cache.transacoesPorMes = {};
    db.transacoes.forEach(t => {
        const dt = new Date(t.data || t.id);
        const key = `${dt.getFullYear()}-${dt.getMonth()}`;
        if (!Cache.transacoesPorMes[key]) Cache.transacoesPorMes[key] = [];
        Cache.transacoesPorMes[key].push(t);
    });
};

const loadData = () => {
    collections.forEach(col => {
        const stored = localStorage.getItem(DB_PREFIX + col);
        try {
            db[col] = stored ? JSON.parse(stored) : initialDB[col];
        } catch (error) {
            db[col] = initialDB[col];
        }
    });

    collections.forEach(col => {
        if (Array.isArray(initialDB[col])) {
            if (!Array.isArray(db[col])) db[col] = initialDB[col];
            db[col] = db[col].filter(item => item !== null && item !== undefined);
        }
    });

    // SISTEMA DE AUTOCURA PARA CATEGORIAS
    if (db.categorias.length > 0) {
        const categoryDefaults = {
            'Alimentação': { icone: 'fa-utensils', cor: '#F97316' },
            'Moradia': { icone: 'fa-house', cor: '#8B5CF6' },
            'Transporte': { icone: 'fa-car', cor: '#3B82F6' },
            'Lazer': { icone: 'fa-gamepad', cor: '#EC4899' },
            'Saúde': { icone: 'fa-heart-pulse', cor: '#F43F5E' },
            'Salário': { icone: 'fa-money-bill-wave', cor: '#10B981' },
            'Serviços': { icone: 'fa-bolt', cor: '#06B6D4' },
            'Educação': { icone: 'fa-graduation-cap', cor: '#6366F1' },
            'Compras': { icone: 'fa-bag-shopping', cor: '#F59E0B' }
        };
        
        db.categorias = db.categorias.map((c, index) => {
            if (typeof c === 'string') {
                const def = categoryDefaults[c] || { icone: 'fa-tag', cor: '#9CA3AF' };
                return { id: 'cat_' + Date.now() + index, nome: c, icone: def.icone, cor: def.cor };
            } else if (typeof c === 'object' && c !== null) {
                return {
                    id: c.id || 'cat_' + Date.now() + index,
                    nome: c.nome || 'Categoria ' + (index + 1),
                    icone: c.icone || 'fa-tag',
                    cor: c.cor || '#9CA3AF'
                };
            }
            return null;
        }).filter(c => c !== null);
        
        localStorage.setItem(DB_PREFIX + 'categorias', JSON.stringify(db.categorias));
    }

    const oldCardExpensesStr = localStorage.getItem(DB_PREFIX + 'comprasCartao');
    if (oldCardExpensesStr) {
        try {
            const oldCardExpenses = JSON.parse(oldCardExpensesStr);
            let migrated = false;
            oldCardExpenses.forEach(compra => {
                if (compra && compra.id && !db.transacoes.find(t => t.id === compra.id)) {
                    db.transacoes.push({
                        id: compra.id,
                        desc: compra.desc || 'Despesa de Cartão',
                        valor: compra.valor || 0,
                        tipo: 'despesa',
                        categoria: compra.categoria || 'Outros',
                        bancoId: compra.cartaoId,
                        isCartao: true,
                        formaPagamento: 'Cartão de Crédito',
                        data: compra.data || new Date().toISOString().split('T')[0],
                        parcelaAtual: compra.parcelaAtual || 1,
                        totalParcelas: compra.totalParcelas || 1,
                        recorrente: (compra.totalParcelas || 1) > 1,
                        grupoId: compra.parentId || compra.id,
                        codigoRef: compra.codigoRef,
                        contatoId: compra.contatoId || null
                    });
                    migrated = true;
                }
            });
            if (migrated) {
                db.transacoes.sort((a,b) => new Date(b.data) - new Date(a.data));
                localStorage.setItem(DB_PREFIX + 'transacoes', JSON.stringify(db.transacoes));
            }
            localStorage.removeItem(DB_PREFIX + 'comprasCartao');
        } catch(e) {
            console.error('Erro na normalização de cartões:', e);
        }
    }
};

loadData();

Object.defineProperty(db, 'comprasCartao', {
    get: function() {
        return this.transacoes.filter(t => t.isCartao).map(t => ({
            id: t.id,
            cartaoId: t.bancoId,
            desc: t.desc,
            valor: t.valor,
            categoria: t.categoria,
            parcelaAtual: t.parcelaAtual,
            totalParcelas: t.totalParcelas,
            data: t.data,
            codigoRef: t.codigoRef,
            parentId: t.grupoId,
            contatoId: t.contatoId
        }));
    }
});

const persist = (col) => {
    if (col && db[col] !== undefined) {
        localStorage.setItem(DB_PREFIX + col, JSON.stringify(db[col]));
    } else {
        collections.forEach(c => localStorage.setItem(DB_PREFIX + c, JSON.stringify(db[c])));
    }
    clearCache(); 
    document.dispatchEvent(new Event('db-updated'));
};

const applyBalanceDelta = (t, isReverse = false) => {
    if (t.isCartao) return; // Cartões não abatem saldo até o pagamento da fatura
    const b = db.bancos.find(x => x.id === t.bancoId);
    if (b) {
        const amount = t.tipo === 'receita' ? t.valor : -t.valor;
        b.saldo += isReverse ? -amount : amount;
        persist('bancos');
    }
};

export const UserRepo = {
    update: (newData) => {
        db.usuario = { ...db.usuario, ...newData };
        persist('usuario');
        return true;
    }
};

export const MentoriaRepo = {
    saveSnapshot: (snapshot) => {
        const existe = db.historicoMentoria.findIndex(h => h.mesAno === snapshot.mesAno);
        if (existe >= 0) {
            db.historicoMentoria[existe] = snapshot;
        } else {
            db.historicoMentoria.unshift(snapshot);
        }
        db.historicoMentoria.sort((a,b) => b.timestamp - a.timestamp);
        persist('historicoMentoria');
    }
};

export const BankRepo = {
    add: (item) => { 
        const novoBanco = {
            ...item,
            dataCriacao: item.dataCriacao || new Date().toISOString().split('T')[0]
        };
        db.bancos.unshift(novoBanco); 
        persist('bancos'); 
        return true; 
    },
    remove: (id) => { 
        db.bancos = db.bancos.filter(i => i.id.toString() !== id.toString()); 
        persist('bancos'); 
    },
    recalculateAll: () => {
        // Deprecated: O saldo agora é controlado via deltas em tempo real para evitar deriva irreal do histórico de transações.
    }
};

export const TransactionsRepo = {
    getAll: () => db.transacoes,
    
    getByMonth: (ano, mes) => {
        if (!Cache.transacoesPorMes) buildMonthlyCache();
        return Cache.transacoesPorMes[`${ano}-${mes}`] || [];
    },
    
    getCardExpensesByMonth: (ano, mes) => {
        return TransactionsRepo.getByMonth(ano, mes).filter(t => t.isCartao).map(t => ({
            id: t.id, cartaoId: t.bancoId, desc: t.desc, valor: t.valor, categoria: t.categoria,
            parcelaAtual: t.parcelaAtual, totalParcelas: t.totalParcelas, data: t.data, codigoRef: t.codigoRef, parentId: t.grupoId
        }));
    },
    
    add: (item) => {
        const t = { ...item };
        if (!t.codigoRef) t.codigoRef = `TX-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
        db.transacoes.unshift(t);
        applyBalanceDelta(t);
        persist('transacoes');
        return true;
    },
    
    addRecurrent: (t, parcelas) => {
        const dataOriginal = new Date(t.data + 'T12:00:00');
        const diaOriginal = dataOriginal.getDate();
        const grupoId = Date.now();
        const baseRef = `TX-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

        for (let i = 0; i < parcelas; i++) {
            let dataParcela = new Date(dataOriginal);
            dataParcela.setMonth(dataOriginal.getMonth() + i);
            if (dataParcela.getDate() !== diaOriginal) dataParcela.setDate(0); 

            const newT = {
                ...t,
                id: grupoId + i,
                data: dataParcela.toISOString().split('T')[0],
                parcelaAtual: i + 1,
                totalParcelas: parcelas,
                grupoId: grupoId,
                codigoRef: `${baseRef}-${i + 1}`
            };
            db.transacoes.unshift(newT);
            applyBalanceDelta(newT);
        }
        persist('transacoes');
    },
    
    addCardExpense: (compra) => {
        const valorBaseParcela = Math.round((compra.total / compra.parcelas) * 100) / 100;
        const diferenca = parseFloat((compra.total - (valorBaseParcela * compra.parcelas)).toFixed(2));
        
        const dataOriginal = new Date(compra.data + 'T12:00:00');
        const diaOriginal = dataOriginal.getDate();
        const grupoId = Date.now();
        const baseRef = `TX-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
        
        for (let i = 0; i < compra.parcelas; i++) {
            let dataParcela = new Date(dataOriginal);
            dataParcela.setMonth(dataOriginal.getMonth() + i);
            if (dataParcela.getDate() !== diaOriginal) dataParcela.setDate(0); 
            
            let valorFinal = valorBaseParcela;
            if (i === 0) valorFinal = parseFloat((valorFinal + diferenca).toFixed(2));

            db.transacoes.unshift({
                id: grupoId + i,
                desc: compra.desc,
                valor: valorFinal,
                tipo: 'despesa',
                categoria: compra.categoria,
                bancoId: compra.cartaoId,
                isCartao: true,
                formaPagamento: 'Cartão de Crédito',
                data: dataParcela.toISOString().split('T')[0],
                parcelaAtual: i + 1,
                totalParcelas: compra.parcelas,
                recorrente: compra.parcelas > 1,
                grupoId: compra.id || grupoId,
                codigoRef: compra.parcelas > 1 ? `${baseRef}-${i + 1}` : baseRef,
                contatoId: compra.contatoId || null
            });
        }
        persist('transacoes');
    },
    
    update: (id, newData) => {
        const index = db.transacoes.findIndex(t => t.id.toString() === id.toString());
        if (index !== -1) {
            const oldT = db.transacoes[index];
            applyBalanceDelta(oldT, true); // Reverte o impacto antigo no saldo
            
            db.transacoes[index] = { ...oldT, ...newData };
            
            applyBalanceDelta(db.transacoes[index]); // Aplica o novo impacto no saldo
            persist('transacoes');
            return true;
        }
        return false;
    },
    
    delete: (id) => {
        const strId = id.toString();
        const target = db.transacoes.find(item => item.id.toString() === strId);
        if (target) applyBalanceDelta(target, true); // Reverte o impacto no saldo ao apagar
        
        db.transacoes = db.transacoes.filter(item => item.id.toString() !== strId);
        persist('transacoes');
    },
    
    deleteMultiple: (idsArray) => {
        if (!idsArray || idsArray.length === 0) return;
        const strIds = idsArray.map(id => id.toString());
        
        strIds.forEach(strId => {
            const target = db.transacoes.find(t => t.id.toString() === strId);
            if (target) applyBalanceDelta(target, true); // Reverte o impacto em lote
        });

        db.transacoes = db.transacoes.filter(t => !strIds.includes(t.id.toString()));
        persist('transacoes');
    }
};

export const CardRepo = {
    add: (item) => { db.cartoes.unshift(item); persist('cartoes'); return true; },
    remove: (id) => { db.cartoes = db.cartoes.filter(i => i.id.toString() !== id.toString()); persist('cartoes'); }
};

export const GoalRepo = {
    add: (item) => { db.metas.unshift(item); persist('metas'); return true; },
    remove: (id) => { db.metas = db.metas.filter(i => i.id.toString() !== id.toString()); persist('metas'); },
    deposit: (id, val) => {
        const g = db.metas.find(x => x.id === id);
        if(g) { g.atual += val; persist('metas'); }
    }
};

export const BudgetRepo = {
    add: (item) => { db.orcamentos.unshift(item); persist('orcamentos'); return true; },
    remove: (id) => { db.orcamentos = db.orcamentos.filter(i => i.id.toString() !== id.toString()); persist('orcamentos'); },
    updateLimit: (categoria, limite) => {
        const existe = db.orcamentos.findIndex(o => o.categoria === categoria);
        if (existe >= 0) db.orcamentos[existe].limite = limite;
        else db.orcamentos.push({ id: Date.now(), categoria, limite });
        persist('orcamentos');
    }
};

export const CategoryRepo = {
    add: (item) => {
        if (!db.categorias.some(c => c.nome.toLowerCase() === item.nome.toLowerCase())) {
            db.categorias.push(item); 
            persist('categorias'); 
            return true;
        }
        return false;
    },
    remove: (id) => { 
        db.categorias = db.categorias.filter(c => c.id.toString() !== id.toString()); 
        persist('categorias'); 
    }
};

export const ContactRepo = {
    add: (item) => { db.contatos.unshift(item); persist('contatos'); return true; },
    remove: (id) => { db.contatos = db.contatos.filter(i => i.id.toString() !== id.toString()); persist('contatos'); }
};

export const NotificationRepo = {
    add: (item) => { db.notificacoes.unshift(item); persist('notificacoes'); return true; },
    remove: (id) => { db.notificacoes = db.notificacoes.filter(i => i.id.toString() !== id.toString()); persist('notificacoes'); },
    markRead: (id) => {
        const n = db.notificacoes.find(x => x.id === id);
        if (n) { n.lida = true; persist('notificacoes'); }
    },
    markAllRead: () => { db.notificacoes.forEach(n => n.lida = true); persist('notificacoes'); },
    updateConfig: (key, value) => { db.configNotificacoes[key] = value; persist('configNotificacoes'); }
};

export const ScheduleRepo = {
    add: (item) => { db.agendamentos.unshift(item); persist('agendamentos'); return true; },
    update: (id, newData) => {
        const index = db.agendamentos.findIndex(a => a.id.toString() === id.toString());
        if (index !== -1) {
            db.agendamentos[index] = { ...db.agendamentos[index], ...newData };
            persist('agendamentos');
            return true;
        }
        return false;
    },
    remove: (id) => { db.agendamentos = db.agendamentos.filter(i => i.id.toString() !== id.toString()); persist('agendamentos'); }
};

export const Database = {
    getTransacoesPorMes: TransactionsRepo.getByMonth,
    getComprasCartaoPorMes: TransactionsRepo.getCardExpensesByMonth,
    save: persist,
    saveMentoriaSnapshot: MentoriaRepo.saveSnapshot,
    add: (col, item) => {
        switch(col) {
            case 'categorias': return CategoryRepo.add(item);
            case 'transacoes': return TransactionsRepo.add(item);
            case 'bancos': return BankRepo.add(item);
            case 'cartoes': return CardRepo.add(item);
            case 'metas': return GoalRepo.add(item);
            case 'orcamentos': return BudgetRepo.add(item);
            case 'notificacoes': return NotificationRepo.add(item);
            case 'contatos': return ContactRepo.add(item);
            case 'agendamentos': return ScheduleRepo.add(item);
        }
        return false;
    },
    addRecorrente: TransactionsRepo.addRecurrent,
    remove: (col, id) => {
        switch(col) {
            case 'transacoes': case 'comprasCartao': return TransactionsRepo.delete(id);
            case 'categorias': return CategoryRepo.remove(id);
            case 'bancos': return BankRepo.remove(id);
            case 'cartoes': return CardRepo.remove(id);
            case 'metas': return GoalRepo.remove(id);
            case 'orcamentos': return BudgetRepo.remove(id);
            case 'notificacoes': return NotificationRepo.remove(id);
            case 'contatos': return ContactRepo.remove(id);
            case 'agendamentos': return ScheduleRepo.remove(id);
        }
    },
    removeMultiple: (col, ids) => {
        if (col === 'transacoes') TransactionsRepo.deleteMultiple(ids);
    },
    updateTransaction: TransactionsRepo.update,
    updateAgendamento: ScheduleRepo.update,
    addCardExpense: TransactionsRepo.addCardExpense,
    updateConfig: NotificationRepo.updateConfig,
    updateBudget: BudgetRepo.updateLimit,
    depositGoal: GoalRepo.deposit,
    updateUser: UserRepo.update,
    markNotificationRead: NotificationRepo.markRead,
    markAllNotificationsRead: NotificationRepo.markAllRead,
    getTotals: () => ({
        receitas: db.transacoes.filter(t => t.tipo === 'receita').reduce((a, b) => a + (b.valor || 0), 0),
        despesas: db.transacoes.filter(t => t.tipo === 'despesa').reduce((a, b) => a + (b.valor || 0), 0),
        saldo: db.bancos.reduce((a, b) => a + (b.saldo || 0), 0)
    })
};