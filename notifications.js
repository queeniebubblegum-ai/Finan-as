import { Utils } from './utils.js';
import { Database, db } from './db.js';
import { MentorEngine } from './mentorEngine.js';

export const Notifications = {
    engine: () => {
        const hoje = new Date();
        const config = db.configNotificacoes;
        
        const transacoesMesAtual = Database.getTransacoesPorMes(hoje.getFullYear(), hoje.getMonth());

        try {
            const dadosAnora = MentorEngine.extrairDadosParaAnora(db, Database);
            const resultadoMentoria = MentorEngine.calculateMentorScore(dadosAnora);
            
            // A Anora só avalia estado crítico se já passou do Onboarding
            if (!resultadoMentoria.isOnboarding) {
                if (resultadoMentoria.pillars.futuro < 40) {
                    const idNotif = `anora_futuro_${hoje.getMonth()}_${hoje.getFullYear()}`;
                    if (!db.notificacoes.find(n => n.geradorId === idNotif)) {
                        Database.add('notificacoes', {
                            id: Date.now() + Math.random(),
                            geradorId: idNotif,
                            tipo: 'anora_alerta',
                            titulo: 'Alerta Estratégico: O seu Futuro',
                            mensagem: 'O peso das faturas e parcelamentos nos próximos meses está crítico. Evite novas dívidas de longo prazo.',
                            data: hoje.toISOString(),
                            lida: false
                        });
                    }
                }
                
                if (resultadoMentoria.pillars.fluxoCaixa < 40) {
                    const idNotif = `anora_fluxo_${hoje.getMonth()}_${hoje.getFullYear()}`;
                    if (!db.notificacoes.find(n => n.geradorId === idNotif)) {
                        Database.add('notificacoes', {
                            id: Date.now() + Math.random(),
                            geradorId: idNotif,
                            tipo: 'anora_alerta',
                            titulo: 'Alerta Estratégico: Fluxo de Caixa',
                            mensagem: 'Sua margem de manobra financeira este mês está quase nula. Cuidado com despesas não planejadas.',
                            data: hoje.toISOString(),
                            lida: false
                        });
                    }
                }
            }
        } catch (err) {
            console.warn("Falha ao gerar alertas da Anora:", err);
        }

        if (config.orcamentoAtivo) {
            db.orcamentos.forEach(orc => {
                const gastos = transacoesMesAtual.filter(t => t.tipo === 'despesa' && t.categoria === orc.categoria).reduce((a,b) => a+(b.valor||0), 0);
                const pct = (gastos / orc.limite) * 100;
                
                if (pct >= config.orcamentoPct) {
                    const idNotif = `orc_${orc.categoria}_${hoje.getMonth()}_${hoje.getFullYear()}`;
                    if (!db.notificacoes.find(n => n.geradorId === idNotif)) {
                        Database.add('notificacoes', {
                            id: Date.now() + Math.random(),
                            geradorId: idNotif,
                            tipo: 'orcamento',
                            titulo: 'Alerta de Orçamento',
                            mensagem: `A categoria ${orc.categoria} já consumiu ${pct.toFixed(0)}% do limite.`,
                            data: hoje.toISOString(),
                            lida: false
                        });
                    }
                }
            });
        }

        if (config.contasAtivo) {
            const limiteData = new Date(hoje);
            limiteData.setDate(hoje.getDate() + config.contasDias);
            
            db.agendamentos.filter(a => a.status === 'pendente' && a.tipo === 'despesa').forEach(a => {
                const aData = new Date(a.dataVencimento + 'T12:00:00');
                if (aData.setHours(0,0,0,0) >= hoje.setHours(0,0,0,0) && aData <= limiteData) {
                    const diffTime = aData - hoje;
                    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                    const idNotif = `agendamento_${a.id}`;
                    
                    if (!db.notificacoes.find(n => n.geradorId === idNotif)) {
                        Database.add('notificacoes', {
                            id: Date.now() + Math.random(),
                            geradorId: idNotif,
                            tipo: 'conta',
                            titulo: 'Conta a vencer',
                            mensagem: `${a.desc} vence em ${diffDays} dia(s) - ${Utils.formatMoney(a.valor)}`,
                            data: new Date().toISOString(),
                            lida: false
                        });
                    }
                }
            });
        }
    },

    updateBadge: () => {
        const naoLidas = db.notificacoes.filter(n => !n.lida).length;
        const badgeDrawer = document.getElementById('notif-count-title');
        const mobileBadge = document.getElementById('notif-badge-mobile');
        
        if (naoLidas > 0) {
            if (badgeDrawer) { badgeDrawer.innerText = naoLidas; badgeDrawer.classList.remove('hidden'); }
            if (mobileBadge) { mobileBadge.innerText = naoLidas; mobileBadge.classList.remove('hidden'); }
        } else {
            if (badgeDrawer) badgeDrawer.classList.add('hidden');
            if (mobileBadge) mobileBadge.classList.add('hidden');
        }
    },

    togglePanel: () => {
        window.App.viewState.isNotifOpen = !window.App.viewState.isNotifOpen;
        const drawer = document.getElementById('notif-drawer');
        const overlay = document.getElementById('notif-overlay');
        
        if (window.App.viewState.isNotifOpen) {
            drawer.classList.remove('translate-x-full');
            overlay.classList.remove('hidden');
            Notifications.renderPanel();
        } else {
            drawer.classList.add('translate-x-full');
            overlay.classList.add('hidden');
        }
    },

    switchTab: (tab) => {
        window.App.viewState.notifTab = tab;
        const tabAlertas = document.getElementById('tab-notif-alertas');
        const tabConfig = document.getElementById('tab-notif-config');
        
        if (tab === 'alertas') {
            tabAlertas.className = "flex-1 py-3 text-sm font-bold border-b-2 border-text-primary text-text-primary transition-colors";
            tabConfig.className = "flex-1 py-3 text-sm font-medium border-b-2 border-transparent text-text-secondary hover:text-text-primary transition-colors";
        } else {
            tabConfig.className = "flex-1 py-3 text-sm font-bold border-b-2 border-text-primary text-text-primary transition-colors";
            tabAlertas.className = "flex-1 py-3 text-sm font-medium border-b-2 border-transparent text-text-secondary hover:text-text-primary transition-colors";
        }
        Notifications.renderPanel();
    },

    renderPanel: () => {
        if (window.App.viewState.notifTab === 'alertas') {
            window.App.updateDOM('notif-content', Notifications.alertasListHTML(db.notificacoes));
        } else {
            window.App.updateDOM('notif-content', Notifications.settingsViewHTML(db.configNotificacoes));
        }
    },

    markAsRead: (id) => { Database.markNotificationRead(id); Notifications.renderPanel(); Notifications.updateBadge(); },
    markAllAsRead: () => { Database.markAllNotificationsRead(); Notifications.renderPanel(); Notifications.updateBadge(); },
    delete: (id) => { Database.remove('notificacoes', id); Notifications.renderPanel(); Notifications.updateBadge(); },
    
    saveConfig: (key, value) => { Database.updateConfig(key, value); Notifications.engine(); },

    alertasListHTML: (notificacoes) => {
        const sorted = [...notificacoes].sort((a, b) => {
            if (a.lida === b.lida) return new Date(b.data) - new Date(a.data);
            return a.lida ? 1 : -1;
        });

        const numUnread = sorted.filter(n => !n.lida).length;

        const listHtml = sorted.map(n => {
            const isAnora = n.tipo === 'anora_alerta';
            const isOrcamento = n.tipo === 'orcamento';
            const isConta = n.tipo === 'conta';
            
            let iconWrap, icon;
            if (isAnora) {
                iconWrap = 'text-white border-none shadow-soft';
                icon = 'fa-fire';
            } else if (isOrcamento) {
                iconWrap = 'text-credit bg-surface border-border border'; 
                icon = 'fa-chart-pie';
            } else if (isConta) {
                iconWrap = 'text-danger bg-surface border-border border'; 
                icon = 'fa-file-invoice-dollar';
            } else {
                iconWrap = 'text-text-secondary bg-surface border-border border';
                icon = 'fa-bell';
            }
            
            const dateObj = new Date(n.data);
            const timeStr = dateObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
            const dateStr = dateObj.toLocaleDateString('pt-BR');

            const anoraStyle = isAnora ? 'style="background: linear-gradient(135deg, #1F0F42 0%, #2E1760 100%); color: #FFFFFF;"' : '';
            const iconAnoraStyle = isAnora ? 'style="background-color: #6C3BB6;"' : '';

            return `
            <div class="group flex items-start gap-4 p-5 border-b border-border hover:bg-bg transition-colors ${!n.lida ? 'bg-surface' : 'opacity-60 bg-bg'} relative" ${!n.lida && isAnora ? anoraStyle : ''}>
                <div class="w-10 h-10 rounded-[12px] flex items-center justify-center flex-shrink-0 ${iconWrap} transition-transform group-hover:scale-110" ${iconAnoraStyle}>
                    <i class="fa-solid ${icon}"></i>
                </div>
                <div class="flex-1 min-w-0 pr-12">
                    <h4 class="text-sm font-bold ${!n.lida && isAnora ? 'text-white' : 'text-text-primary'} font-primary leading-tight mb-1 truncate ${!n.lida ? '' : 'font-medium'}">${Utils.escapeHTML(n.titulo)}</h4>
                    <p class="text-xs ${!n.lida && isAnora ? 'text-brand-soft' : 'text-text-secondary'} mb-2 leading-relaxed break-words">${Utils.escapeHTML(n.mensagem)}</p>
                    <span class="text-[10px] ${!n.lida && isAnora ? 'text-brand-soft/80' : 'text-text-secondary'} font-medium">${dateStr} às ${timeStr}</span>
                </div>
                <div class="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    ${!n.lida ? `<button onclick="Notifications.markAsRead('${n.id}')" title="Marcar como lida" class="w-7 h-7 flex items-center justify-center rounded-[8px] text-text-secondary hover:text-success hover:bg-bg border border-transparent hover:border-border transition-colors"><i class="fa-solid fa-check text-xs"></i></button>` : ''}
                    <button onclick="Notifications.delete('${n.id}')" title="Excluir" class="w-7 h-7 flex items-center justify-center rounded-[8px] text-text-secondary hover:text-danger hover:bg-bg border border-transparent hover:border-border transition-colors"><i class="fa-regular fa-trash-can text-xs"></i></button>
                </div>
                ${!n.lida ? `<div class="absolute right-5 top-5 w-2 h-2 rounded-full ${isAnora ? 'bg-brand-soft animate-ping' : 'bg-brand-medium'} group-hover:hidden"></div>` : ''}
            </div>`;
        }).join('');

        return `
            <div class="flex justify-between items-center p-4 border-b border-border bg-bg">
                <span class="text-[10px] font-black uppercase tracking-widest text-text-secondary">Últimos Alertas</span>
                ${numUnread > 0 ? `<button onclick="Notifications.markAllAsRead()" class="text-xs font-bold text-text-secondary hover:text-text-primary flex items-center gap-1 transition-colors bg-surface border border-border px-3 py-1.5 rounded-[8px]"><i class="fa-solid fa-check-double"></i> Limpar Caixa</button>` : '<span class="text-[10px] text-text-secondary">Caixa Limpa</span>'}
            </div>
            <div>
                ${listHtml || '<div class="text-center py-16 text-text-secondary text-sm flex flex-col items-center gap-3"><i class="fa-regular fa-bell-slash text-4xl opacity-20"></i> <p class="mt-2">Sem notificações no momento.<br><span class="text-[10px] opacity-70">A Anora está monitorando suas finanças.</span></p></div>'}
            </div>
        `;
    },

    settingsViewHTML: (config) => {
        return `
        <div class="p-6 space-y-8">
            <div>
                <div class="flex items-center justify-between mb-2">
                    <h4 class="text-sm font-bold text-text-primary flex items-center gap-2 font-primary"><i class="fa-solid fa-brain text-brand-medium"></i> Mentoria Anora</h4>
                    <span class="text-[10px] bg-surface border border-border text-brand-medium px-2 py-0.5 rounded-full font-bold">Monitoramento Ativo</span>
                </div>
                <p class="text-xs text-text-secondary mb-3">Alertas estratégicos sobre o fluxo de caixa e impacto de faturas.</p>
            </div>
            <hr class="border-border">

            <div>
                <div class="flex items-center justify-between mb-2">
                    <h4 class="text-sm font-bold text-text-primary flex items-center gap-2 font-primary"><i class="fa-solid fa-file-invoice text-danger"></i> Contas a Pagar</h4>
                    <label class="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" class="sr-only peer toggle-checkbox" ${config.contasAtivo ? 'checked' : ''} onchange="Notifications.saveConfig('contasAtivo', this.checked)">
                        <div class="w-9 h-5 bg-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-surface after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-surface after:border-border after:border after:rounded-full after:h-4 after:w-4 after:transition-all toggle-label"></div>
                    </label>
                </div>
                <p class="text-xs text-text-secondary mb-3">Alertar contas da agenda próximas do vencimento</p>
                <div class="flex items-center gap-3 ${!config.contasAtivo ? 'opacity-50 pointer-events-none' : ''}">
                    <span class="text-xs text-text-primary font-medium">Dias antes:</span>
                    <input type="number" min="1" max="30" value="${config.contasDias}" onchange="Notifications.saveConfig('contasDias', parseInt(this.value))" class="w-16 p-1.5 text-center bg-bg border border-border rounded-[8px] text-sm font-bold text-text-primary outline-none focus:border-brand-medium">
                </div>
            </div>
            <hr class="border-border">
            <div>
                <div class="flex items-center justify-between mb-2">
                    <h4 class="text-sm font-bold text-text-primary flex items-center gap-2 font-primary"><i class="fa-solid fa-chart-pie text-credit"></i> Orçamento</h4>
                    <label class="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" class="sr-only peer toggle-checkbox" ${config.orcamentoAtivo ? 'checked' : ''} onchange="Notifications.saveConfig('orcamentoAtivo', this.checked)">
                        <div class="w-9 h-5 bg-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-surface after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-surface after:border-border after:border after:rounded-full after:h-4 after:w-4 after:transition-all toggle-label"></div>
                    </label>
                </div>
                <p class="text-xs text-text-secondary mb-3">Alertar quando próximo do limite de uma categoria</p>
                <div class="flex items-center gap-3 ${!config.orcamentoAtivo ? 'opacity-50 pointer-events-none' : ''}">
                    <span class="text-xs text-text-primary font-medium">Alertar em:</span>
                    <div class="relative w-20">
                        <input type="number" min="50" max="100" value="${config.orcamentoPct}" onchange="Notifications.saveConfig('orcamentoPct', parseInt(this.value))" class="w-full p-1.5 pr-6 bg-bg border border-border rounded-[8px] text-sm font-bold text-text-primary outline-none focus:border-brand-medium">
                        <span class="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-text-secondary font-bold">%</span>
                    </div>
                </div>
            </div>
            <hr class="border-border">
            <div>
                <div class="flex items-center justify-between mb-2">
                    <h4 class="text-sm font-bold text-text-primary flex items-center gap-2 font-primary"><i class="fa-solid fa-bullseye text-investment"></i> Metas Financeiras</h4>
                    <label class="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" class="sr-only peer toggle-checkbox" ${config.metasAtivo ? 'checked' : ''} onchange="Notifications.saveConfig('metasAtivo', this.checked)">
                        <div class="w-9 h-5 bg-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-surface after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-surface after:border-border after:border after:rounded-full after:h-4 after:w-4 after:transition-all toggle-label"></div>
                    </label>
                </div>
                <p class="text-xs text-text-secondary">Alertar sobre metas com baixo progresso</p>
            </div>
        </div>
        `;
    }
};
window.Notifications = Notifications;