export const MentorEngine = {
    calculateMentorScore: (data) => {
        const {
            hasBancos,
            hasTransacoes,
            totalTransacoes,
            totalIncome,
            totalExpenses,
            creditCardUsage,
            futureCommitments,
            currentBalance,
            pastIncome,
            pastExpenses,
            upcomingBillsTotal,
            usuario
        } = data;

        // ETAPAS DE ONBOARDING E APRENDIZADO
        if (!hasBancos) {
            return {
                score: "-",
                classification: "Passo 1 de 3",
                tone: "positivo_estrategico",
                pillars: { fluxoCaixa: 0, reservas: 0, credito: 0, futuro: 0 },
                insights: [
                    "Bem-vindo(a) ao Nuvora! Eu sou a Anora, sua inteligência financeira.",
                    "Para que eu possa começar a construir o seu patrimônio e diagnosticar seus hábitos, precisamos de uma base."
                ],
                knowledgeInfo: MentorEngine.calculateKnowledgeScore(usuario),
                recommendation: "Sua primeira missão: Crie a sua Conta Bancária principal clicando no botão abaixo.",
                onboardingAction: { label: "Criar Conta Bancária", action: "openModal", modal: "modal-banco" },
                isOnboarding: true
            };
        }

        if (!hasTransacoes) {
            return {
                score: "-",
                classification: "Passo 2 de 3",
                tone: "positivo_estrategico",
                pillars: { fluxoCaixa: 0, reservas: 0, credito: 0, futuro: 0 },
                insights: [
                    "Excelente! Sua primeira conta foi criada com sucesso.",
                    "O motor financeiro está pronto. Agora, registre a sua primeira receita (como o seu salário) ou a sua primeira despesa."
                ],
                knowledgeInfo: MentorEngine.calculateKnowledgeScore(usuario),
                recommendation: "Sua missão: Faça o primeiro lançamento para alimentarmos o sistema.",
                onboardingAction: { label: "Fazer Primeiro Lançamento", action: "openModal", modal: "modal-transacao", type: "despesa" },
                isOnboarding: true
            };
        }

        if (totalTransacoes < 4) {
            return {
                score: "-",
                classification: "Fase de Aprendizado",
                tone: "positivo_estrategico",
                pillars: { fluxoCaixa: 0, reservas: 0, credito: 0, futuro: 0 },
                insights: [
                    "Ótimo começo! Já registrei as suas primeiras movimentações.",
                    "Preciso de mais alguns lançamentos para entender o seu padrão de vida e calcular um Diagnóstico Anora fiel à realidade."
                ],
                knowledgeInfo: MentorEngine.calculateKnowledgeScore(usuario),
                recommendation: "Continue registrando os seus gastos e receitas. O seu Score Estratégico será desbloqueado em breve!",
                onboardingAction: { label: "Continuar Lançando", action: "openModal", modal: "modal-transacao", type: "despesa" },
                isOnboarding: true
            };
        }

        // MOTOR NORMAL PÓS-ONBOARDING
        const pillars = {
            fluxoCaixa: MentorEngine.calculateCashflowHealth(totalIncome, totalExpenses),
            reservas: MentorEngine.calculateReservesHealth(currentBalance, totalExpenses),
            credito: MentorEngine.calculateCreditHealth(creditCardUsage, totalIncome),
            futuro: MentorEngine.calculateFutureSecurity(totalIncome, futureCommitments)
        };

        const finalScore = Math.round(
            (pillars.fluxoCaixa +
             pillars.reservas +
             pillars.credito +
             pillars.futuro) / 4
        );

        const classification = MentorEngine.getClassification(finalScore);
        const tone = MentorEngine.getTone(finalScore);
        
        const technicalInsights = MentorEngine.generateInsights(pillars, data);
        const behavioralInsights = MentorEngine.generateBehavioralInsights(data);
        const insights = [...technicalInsights, ...behavioralInsights].slice(0, 4);

        const recommendation = MentorEngine.generateMainRecommendation(pillars, data);
        const knowledgeInfo = MentorEngine.calculateKnowledgeScore(usuario);

        return {
            score: finalScore,
            classification,
            tone,
            pillars,
            insights,
            knowledgeInfo,
            recommendation,
            onboardingAction: null,
            isOnboarding: false
        };
    },

    calculateCashflowHealth: (income, expenses) => {
        if (income === 0) return 0;
        const margin = (income - expenses) / income;

        if (margin >= 0.30) return 100;
        if (margin >= 0.15) return 80;
        if (margin >= 0.05) return 60;
        if (margin > 0) return 40;
        return 10;
    },

    calculateReservesHealth: (balance, expenses) => {
        if (expenses === 0 && balance > 0) return 100;
        if (expenses === 0 && balance <= 0) return 0;
        
        const coverageMonths = balance / expenses;

        if (coverageMonths >= 6) return 100; 
        if (coverageMonths >= 3) return 80;  
        if (coverageMonths >= 1) return 60;  
        if (coverageMonths > 0) return 40;   
        return 10;                           
    },

    calculateCreditHealth: (creditUsage, income) => {
        if (income === 0 && creditUsage > 0) return 10;
        if (income === 0 && creditUsage === 0) return 100;
        const ratio = creditUsage / income;

        if (ratio <= 0.15) return 100;
        if (ratio <= 0.30) return 80;
        if (ratio <= 0.50) return 60;
        if (ratio <= 0.70) return 40;
        return 20;
    },

    calculateFutureSecurity: (income, futureCommitments) => {
        if (income === 0 && futureCommitments > 0) return 10;
        if (income === 0 && futureCommitments === 0) return 100;
        
        const ratio = futureCommitments / income;

        if (ratio <= 0.50) return 100; 
        if (ratio <= 1.00) return 80;  
        if (ratio <= 2.00) return 60;  
        if (ratio <= 3.00) return 40;
        return 20;                     
    },

    getClassification: (score) => {
        if (score >= 80) return "Estrategista";
        if (score >= 65) return "Equilibrado";
        if (score >= 50) return "Vulnerável";
        return "Crítico";
    },

    getTone: (score) => {
        if (score >= 80) return "positivo_estrategico"; 
        if (score >= 60) return "equilibrado";           
        if (score >= 40) return "alerta_direto";         
        return "brutalmente_honesta";                    
    },

    generateInsights: (pillars, data) => {
        const insights = [];
        const marginPct = data.totalIncome > 0 ? (((data.totalIncome - data.totalExpenses) / data.totalIncome) * 100).toFixed(1) : 0;
        const creditPct = data.totalIncome > 0 ? ((data.creditCardUsage / data.totalIncome) * 100).toFixed(1) : 0;
        const coverage = data.totalExpenses > 0 ? (data.currentBalance / data.totalExpenses).toFixed(1) : 0;

        // LÓGICA PREDITIVA (Maior prioridade)
        if (data.upcomingBillsTotal > 0) {
            if (data.currentBalance < data.upcomingBillsTotal) {
                const deficit = data.upcomingBillsTotal - data.currentBalance;
                const deficitFormatado = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(deficit);
                insights.unshift(`🚨 Alerta Preditivo: O seu saldo atual não cobre as contas dos próximos 15 dias (faltam ${deficitFormatado}). Risco elevado de quebra de caixa.`);
            } else if (data.currentBalance < data.upcomingBillsTotal * 1.5) {
                insights.push(`Visão de Futuro: Tem obrigações relevantes nos próximos 15 dias. O seu saldo cobre as despesas, mas a sua margem de segurança ficará apertada.`);
            }
        }

        if (pillars.fluxoCaixa < 60) {
            insights.push(`Sua margem está esmagada em ${marginPct}%. Você está operando no limite da sua renda. Precisa de espaço para respirar.`);
        }

        if (pillars.reservas < 60) {
            insights.push(`Seu saldo atual cobre apenas ${coverage} meses das suas despesas médias. Um imprevisto agora seria um problema severo.`);
        }

        if (pillars.credito < 60) {
            insights.push(`O cartão de crédito está consumindo ${creditPct}% da sua receita. O dinheiro de plástico está ditando as regras do seu mês.`);
        }

        if (pillars.futuro < 60) {
            insights.push(`Você já tem ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(data.futureCommitments)} amarrados em compromissos futuros. O seu "eu" de amanhã já está pagando contas de hoje.`);
        }

        if (data.pastIncome > 0) {
            const pastMargin = (data.pastIncome - data.pastExpenses) / data.pastIncome;
            const currentMargin = data.totalIncome > 0 ? (data.totalIncome - data.totalExpenses) / data.totalIncome : 0;
            
            if (currentMargin > pastMargin && currentMargin > 0.05) {
                insights.push(`Excelente progresso! Sua margem de sobra está maior do que no mês passado. Você está otimizando seus recursos ativamente.`);
            }
        }

        if (insights.length === 0) {
            insights.push("Excelente. Seus índices estão dentro dos padrões estratégicos. Mantenha o foco e não ceda à inflação do estilo de vida.");
        }

        return insights;
    },

    generateBehavioralInsights: (data) => {
        const insights = [];
        const { expensesByCategory, totalIncome } = data;

        const gastosLazer = (expensesByCategory['Lazer'] || 0) + (expensesByCategory['Restaurante'] || 0) + (expensesByCategory['Alimentação'] || 0);
        if (totalIncome > 0 && (gastosLazer / totalIncome) > 0.25) {
            insights.push(`Notei um padrão: você está destinando uma fatia muito alta da sua receita para estilo de vida. Quer que eu te ajude a definir um limite para não comprometer sua margem de investimento?`);
        }

        const gastosTransporte = expensesByCategory['Transporte'] || 0;
        if (totalIncome > 0 && (gastosTransporte / totalIncome) > 0.15) {
            insights.push(`Seus custos de transporte estão altos. Lembre-se de prever os custos de manutenção preventiva da sua moto no orçamento, para não ser pega de surpresa.`);
        }

        return insights;
    },

    generateMainRecommendation: (pillars, data) => {
        // LÓGICA PREDITIVA (Sequestro de Prioridade)
        if (data.upcomingBillsTotal > 0 && data.currentBalance < data.upcomingBillsTotal) {
            return "Ação imediata (Alerta de Liquidez): Congele todos os gastos não essenciais. O seu foco absoluto esta semana deve ser gerar caixa ou resgatar recursos para cobrir as contas iminentes e evitar juros.";
        }

        const lowestPillar = Object.keys(pillars).reduce((a, b) =>
            pillars[a] < pillars[b] ? a : b
        );

        switch (lowestPillar) {
            case "fluxoCaixa":
                return "Ação imediata: Estanque a sangria. Revise suas despesas desta semana e corte o supérfluo para aumentar sua margem real.";
            case "reservas":
                return "Ação imediata: Comece a blindar o seu caixa. Todo o dinheiro extra deve ir para criar um fundo de reserva antes de qualquer outro luxo.";
            case "credito":
                return "Ação imediata: Congele o cartão. Pague suas compras à vista até a dependência do crédito cair para níveis seguros.";
            case "futuro":
                return "Ação imediata: Fim de novos parcelamentos. Seu futuro já está muito sobrecarregado. Pague o que deve antes de assumir novas dívidas.";
            default:
                return "Ação imediata: O cenário está controlado. Aproveite a estabilidade para acelerar os depósitos nas suas Metas Financeiras.";
        }
    },

    calculateKnowledgeScore: (usuario) => {
        const camposChave = ['nome', 'objetivoPrincipal', 'rendaMensalMedia', 'limiteCartaoGlobal'];
        let preenchidos = 0;
        let proximoPasso = null;
        let perguntaOnboarding = null;

        if (!usuario) usuario = {};

        camposChave.forEach(campo => {
            if (usuario[campo] && usuario[campo] !== '') {
                preenchidos++;
            } else if (!proximoPasso) {
                proximoPasso = campo;
            }
        });

        const score = Math.round((preenchidos / camposChave.length) * 100);

        if (proximoPasso === 'nome') {
            perguntaOnboarding = "Como você prefere ser chamado(a)?";
        } else if (proximoPasso === 'objetivoPrincipal') {
            perguntaOnboarding = "Para onde estamos remando? Defina um objetivo principal nas suas configurações para eu poder calibrar as minhas sugestões.";
        } else if (proximoPasso === 'limiteCartaoGlobal') {
            perguntaOnboarding = "Para te proteger do superendividamento, qual é o limite total dos seus cartões hoje? Você pode adicionar isso no seu perfil.";
        } else if (proximoPasso === 'rendaMensalMedia') {
            perguntaOnboarding = "Qual é a sua expectativa de renda mensal? Assim posso te avisar se os gastos saírem do padrão antes do mês acabar.";
        }

        return {
            score,
            perguntaOnboarding,
            isCompleto: score === 100
        };
    },
    
    extrairDadosParaAnora: (db, databaseManager) => {
        const agora = new Date();
        const mesAtual = agora.getMonth();
        const anoAtual = agora.getFullYear();

        let mesPassado = mesAtual - 1;
        let anoPassado = anoAtual;
        if (mesPassado < 0) {
            mesPassado = 11;
            anoPassado--;
        }

        let totalIncome = 0;
        let totalExpenses = 0;
        let creditCardUsage = 0;
        let futureCommitments = 0;

        let pastIncome = 0;
        let pastExpenses = 0;
        let expensesByCategory = {};

        db.transacoes.forEach(t => {
            const dataTransacao = new Date((t.data || t.id) + 'T12:00:00');
            const mesTrans = dataTransacao.getMonth();
            const anoTrans = dataTransacao.getFullYear();

            if (mesTrans === mesAtual && anoTrans === anoAtual) {
                if (t.tipo === 'receita') {
                    totalIncome += t.valor;
                } else if (t.tipo === 'despesa') {
                    totalExpenses += t.valor;
                    if (t.isCartao) {
                        creditCardUsage += t.valor;
                    }
                    const cat = t.categoria || 'Outros';
                    expensesByCategory[cat] = (expensesByCategory[cat] || 0) + t.valor;
                }
            }
            
            if (mesTrans === mesPassado && anoTrans === anoPassado) {
                 if (t.tipo === 'receita') pastIncome += t.valor;
                 else if (t.tipo === 'despesa') pastExpenses += t.valor;
            }

            if (anoTrans > anoAtual || (anoTrans === anoAtual && mesTrans > mesAtual)) {
                if (t.tipo === 'despesa') {
                    futureCommitments += t.valor;
                }
            }
        });

        const currentBalance = databaseManager.getTotals().saldo;

        // CÁLCULO PREDITIVO: Contas a pagar nos próximos 15 dias
        const hojeObj = new Date();
        hojeObj.setHours(0, 0, 0, 0);
        const limitePrevisao = new Date(hojeObj);
        limitePrevisao.setDate(hojeObj.getDate() + 15);

        let upcomingBillsTotal = 0;

        if (db.agendamentos) {
            db.agendamentos.forEach(a => {
                if (a.status === 'pendente' && (!a.tipo || a.tipo === 'despesa')) {
                    const dataVenc = new Date(a.dataVencimento + 'T12:00:00');
                    if (dataVenc >= hojeObj && dataVenc <= limitePrevisao) {
                        upcomingBillsTotal += a.valor;
                    }
                }
            });
        }

        return {
            hasBancos: db.bancos.length > 0,
            hasTransacoes: db.transacoes.length > 0,
            totalTransacoes: db.transacoes.length,
            totalIncome,
            totalExpenses,
            creditCardUsage,
            futureCommitments,
            currentBalance,
            pastIncome,
            pastExpenses,
            upcomingBillsTotal,
            expensesByCategory,
            usuario: db.usuario || {}
        };
    }
};