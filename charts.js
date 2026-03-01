import { Database } from './db.js';

export const ChartManager = {
    instances: { trend: null, reportsFluxo: null, reportsCategoria: null, reportsCompare: null, reportsCartoes: null, reportsPatrimonio: null },
    
    renderAll: (state, dbData) => {
        const ctxFluxo = document.getElementById('reportsFluxoChart');
        if (ctxFluxo) {
            const hoje = new Date();
            const diasMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate();
            const labels = []; const saldos = [];
            let saldoAtual = dbData.bancos.reduce((a,b) => a + b.saldo, 0);
            let acumulado = 0;
            
            const transacoesMes = Database.getTransacoesPorMes(hoje.getFullYear(), hoje.getMonth());

            for(let i = 1; i <= diasMes; i++) {
                labels.push(`${i < 10 ? '0'+i : i}/${hoje.getMonth() < 9 ? '0'+(hoje.getMonth()+1) : hoje.getMonth()+1}`);
                const trDia = transacoesMes.filter(t => {
                    const dt = new Date(t.data || t.id);
                    return dt.getDate() === i;
                });
                const rec = trDia.filter(t => t.tipo === 'receita').reduce((a,b)=>a+b.valor,0);
                const des = trDia.filter(t => t.tipo === 'despesa').reduce((a,b)=>a+b.valor,0);
                acumulado += (rec - des);
                saldos.push(acumulado);
            }
            if (ChartManager.instances.reportsFluxo) ChartManager.instances.reportsFluxo.destroy();
            ChartManager.instances.reportsFluxo = new Chart(ctxFluxo, {
                type: 'line',
                data: { labels: labels, datasets: [{ label: 'Saldo Acumulado', data: saldos, borderColor: '#2563EB', backgroundColor: 'rgba(37, 99, 235, 0.12)', fill: true, tension: 0.4 }] },
                options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { usePointStyle: true } } }, scales: { y: { grid: { borderDash: [5, 5], color: '#E6E8EF' } }, x: { grid: { display: false } } } }
            });
        }

        const ctxCat = document.getElementById('reportsCatChart');
        if (ctxCat) {
            const cats = {}; const hoje = new Date();
            const transacoesMes = Database.getTransacoesPorMes(hoje.getFullYear(), hoje.getMonth());
            
            transacoesMes.filter(t => t.tipo === 'despesa').forEach(t => {
                if(!cats[t.categoria]) cats[t.categoria] = 0;
                cats[t.categoria] += t.valor;
            });
            const labels = Object.keys(cats); const data = Object.values(cats);
            
            // Soft variations within purple-neutral spectrum
            const bgColors = ['#CDBCF2', '#D8C8F8', '#E5DAFB', '#E6E8EF', '#D9D9E3', '#B8A6D9', '#6C3BB6', '#1F0F42'];
            
            if (ChartManager.instances.reportsCategoria) ChartManager.instances.reportsCategoria.destroy();
            ChartManager.instances.reportsCategoria = new Chart(ctxCat, {
                type: 'doughnut',
                data: { labels: labels, datasets: [{ data: data, backgroundColor: bgColors, borderWidth: 2, borderColor: '#FFFFFF', hoverOffset: 4 }] },
                options: { responsive: true, maintainAspectRatio: false, cutout: '70%', plugins: { legend: { display: false } } }
            });
        }

        const ctxComp = document.getElementById('reportsCompChart');
        if (ctxComp) {
            const periodComp = state.reportPeriod || 6;
            const months = []; const incomes = []; const expenses = [];
            const monthNames = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
            const today = new Date();
            for (let i = periodComp - 1; i >= 0; i--) {
                const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
                months.push(`${monthNames[d.getMonth()]}/${d.getFullYear().toString().substr(-2)}`);
                
                const tr = Database.getTransacoesPorMes(d.getFullYear(), d.getMonth());
                
                incomes.push(tr.filter(t => t.tipo === 'receita').reduce((a, b) => a + b.valor, 0));
                expenses.push(tr.filter(t => t.tipo === 'despesa').reduce((a, b) => a + b.valor, 0));
            }
            if (ChartManager.instances.reportsCompare) ChartManager.instances.reportsCompare.destroy();
            ChartManager.instances.reportsCompare = new Chart(ctxComp, {
                type: 'bar',
                data: { labels: months, datasets: [ { label: 'Receitas', data: incomes, backgroundColor: '#16A34A', borderRadius: 0 }, { label: 'Despesas', data: expenses, backgroundColor: '#DC2626', borderRadius: 0 } ] },
                options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, padding: 20 } } }, scales: { y: { border: { display: false }, grid: { color: '#E6E8EF', borderDash: [5,5] } }, x: { border: { display: false }, grid: { display: false } } } }
            });
        }

        const ctxCart = document.getElementById('reportsCartoesChart');
        if (ctxCart) {
            const periodCart = state.reportPeriod || 6;
            const months = []; const data = [];
            const monthNames = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
            const today = new Date();
            for (let i = 0; i < periodCart; i++) {
                const d = new Date(today.getFullYear(), today.getMonth() + i, 1);
                months.push(`${monthNames[d.getMonth()]}/${d.getFullYear().toString().substr(-2)}`);
                
                const comprasCartao = Database.getComprasCartaoPorMes(d.getFullYear(), d.getMonth());
                const exp = comprasCartao.reduce((a,b) => a+b.valor, 0);
                
                data.push(exp);
            }
            if (ChartManager.instances.reportsCartoes) ChartManager.instances.reportsCartoes.destroy();
            ChartManager.instances.reportsCartoes = new Chart(ctxCart, {
                type: 'bar',
                data: { labels: months, datasets: [{ data: data, backgroundColor: '#D97706', barThickness: 40, borderRadius: 4 }] },
                options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { border: { display: false }, grid: { color: '#E6E8EF', borderDash: [5,5] }, ticks: { callback: v => 'R$'+(v/1000)+'k' } }, x: { border: { display: false }, grid: { display: false } } } }
            });
        }

        const ctxPatr = document.getElementById('reportsPatrimonioChart');
        if (ctxPatr) {
            const periodPatr = state.reportPeriod || 6;
            const months = []; const sBancario = []; const sMetas = [];
            const monthNames = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
            const today = new Date();
            const saldoAt = dbData.bancos.reduce((a,b)=>a+b.saldo, 0);
            const metaAt = dbData.metas.reduce((a,b)=>a+b.atual, 0);
            for (let i = periodPatr - 1; i >= 0; i--) {
                const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
                months.push(`${monthNames[d.getMonth()]}/${d.getFullYear().toString().substr(-2)}`);
                sBancario.push(Math.max(0, saldoAt - (i * (saldoAt * 0.15)))); 
                sMetas.push(Math.max(0, metaAt - (i * (metaAt * 0.05))));
            }
            if (ChartManager.instances.reportsPatrimonio) ChartManager.instances.reportsPatrimonio.destroy();
            ChartManager.instances.reportsPatrimonio = new Chart(ctxPatr, {
                type: 'line',
                data: { labels: months, datasets: [
                    { label: 'Saldo Bancário', data: sBancario, borderColor: '#2563EB', backgroundColor: 'rgba(37, 99, 235, 0.12)', fill: true, tension: 0.4 },
                    { label: 'Metas', data: sMetas, borderColor: '#7C3AED', backgroundColor: 'transparent', fill: false, tension: 0.4 }
                ]},
                options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, padding: 20 } } }, scales: { y: { border: { display: false }, grid: { color: '#E6E8EF', borderDash: [5,5] }, ticks: { callback: v => 'R$'+(v/1000)+'k' } }, x: { border: { display: false }, grid: { display: false } } } }
            });
        }
    },

    renderCategoriasPageChart: (db) => {
        const ctx = document.getElementById('categoriasPageChart');
        if (!ctx) return;
        
        if (window.categoriasPageChartInstance) {
            window.categoriasPageChartInstance.destroy();
        }

        const hoje = new Date();
        const trMes = db.transacoes.filter(t => {
            if (t.tipo !== 'despesa') return false;
            const d = new Date(t.data || t.id);
            return d.getMonth() === hoje.getMonth() && d.getFullYear() === hoje.getFullYear();
        });

        const gastosPorCat = {};
        trMes.forEach(t => {
            if (!gastosPorCat[t.categoria]) gastosPorCat[t.categoria] = 0;
            gastosPorCat[t.categoria] += t.valor;
        });

        const labels = [];
        const data = [];
        const colors = [];

        Object.entries(gastosPorCat)
            .sort((a, b) => b[1] - a[1])
            .forEach(([cat, val]) => {
                labels.push(cat);
                data.push(val);
                const catObj = db.categorias.find(c => c.nome === cat);
                colors.push(catObj && catObj.cor ? catObj.cor : '#6C3BB6');
            });

        if (data.length === 0) {
            labels.push('Sem despesas');
            data.push(1);
            colors.push('#334155');
        }

        const isDark = document.documentElement.classList.contains('dark');

        window.categoriasPageChartInstance = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: colors,
                    borderWidth: 2,
                    borderColor: isDark ? '#1E293B' : '#FFFFFF',
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '70%',
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                if (context.label === 'Sem despesas') return ' R$ 0,00';
                                return ' R$ ' + context.raw.toLocaleString('pt-BR', { minimumFractionDigits: 2 });
                            }
                        }
                    }
                }
            }
        });
    }
};