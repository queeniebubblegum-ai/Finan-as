export const Utils = {
    escapeHTML: (str) => {
        if (str === null || str === undefined) return '';
        if (typeof str !== 'string') str = String(str);
        return str.replace(/[&<>'"]/g, tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag));
    },

    html: (strings, ...values) => {
        return strings.reduce((acc, str, i) => {
            const val = values[i - 1];
            const safeVal = (val === null || val === undefined) ? '' :
                            (Array.isArray(val) ? val.join('') : Utils.escapeHTML(val));
            return acc + safeVal + str;
        });
    },

    formatMoney: (v) => {
        if (isNaN(v)) return 'R$ 0,00';
        return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    },

    formatBankName: (banco) => {
        if (!banco) return 'Conta Desconhecida';
        const inst = banco.instituicao && banco.instituicao !== 'Outro' ? banco.instituicao : '';
        return inst ? `${inst} - ${banco.nome}` : banco.nome;
    },

    showToast: (msg, type = 'success') => {
        const container = document.getElementById('toast-container');
        if(!container) return;
        const toast = document.createElement('div');
        
        const isError = type === 'error';
        const bgColor = isError ? 'bg-[#E11D48] text-white' : 'bg-surface border border-border text-text-primary';
        const iconColor = isError ? 'text-white' : 'text-success';
        const icon = isError ? 'fa-circle-exclamation' : 'fa-circle-check';
        
        toast.className = `pointer-events-auto flex items-center gap-3 px-5 py-3.5 rounded-[12px] shadow-2xl font-bold text-sm transition-all transform duration-300 translate-y-[-20px] opacity-0 ${bgColor}`;
        toast.innerHTML = `<i class="fa-solid ${icon} ${iconColor} text-lg"></i> <span>${Utils.escapeHTML(msg)}</span>`;
        container.appendChild(toast);
        
        requestAnimationFrame(() => {
            toast.classList.remove('translate-y-[-20px]', 'opacity-0');
            toast.classList.add('translate-y-0', 'opacity-100');
        });

        setTimeout(() => {
            toast.classList.remove('translate-y-0', 'opacity-100');
            toast.classList.add('translate-y-[-20px]', 'opacity-0');
            setTimeout(() => toast.remove(), 300);
        }, 4000);
    },

    debounce: (func, wait) => {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    morphDOM: (targetNode, newHTML) => {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = newHTML;

        const updateNode = (oldNode, newNode) => {
            if (!oldNode || !newNode) return;
            
            if (oldNode.nodeType !== newNode.nodeType || oldNode.nodeName !== newNode.nodeName) {
                oldNode.replaceWith(newNode.cloneNode(true));
                return;
            }
            
            if (oldNode.nodeType === Node.TEXT_NODE) {
                if (oldNode.textContent !== newNode.textContent) {
                    oldNode.textContent = newNode.textContent;
                }
                return;
            }

            const oldAttrs = oldNode.attributes;
            const newAttrs = newNode.attributes;
            if (oldAttrs && newAttrs) {
                for (let i = oldAttrs.length - 1; i >= 0; i--) {
                    const name = oldAttrs[i].name;
                    if (!newNode.hasAttribute(name)) oldNode.removeAttribute(name);
                }
                for (let i = 0; i < newAttrs.length; i++) {
                    const name = newAttrs[i].name;
                    const val = newAttrs[i].value;
                    if (oldNode.getAttribute(name) !== val) {
                        oldNode.setAttribute(name, val);
                    }
                }
            }

            if (['INPUT', 'TEXTAREA', 'SELECT'].includes(oldNode.tagName)) {
                if (oldNode.value !== newNode.value) oldNode.value = newNode.value;
                if (oldNode.checked !== newNode.checked) oldNode.checked = newNode.checked;
            }

            const oldChildren = Array.from(oldNode.childNodes);
            const newChildren = Array.from(newNode.childNodes);
            
            const keyedOld = {};
            oldChildren.forEach(child => {
                if (child.nodeType === Node.ELEMENT_NODE && child.hasAttribute('data-key')) {
                    keyedOld[child.getAttribute('data-key')] = child;
                }
            });

            for (let i = 0; i < newChildren.length; i++) {
                const newChild = newChildren[i];
                const key = newChild.nodeType === Node.ELEMENT_NODE ? newChild.getAttribute('data-key') : null;
                let oldChild = oldChildren[i];

                if (key && keyedOld[key]) {
                    const matchedOldChild = keyedOld[key];
                    if (matchedOldChild !== oldChild) {
                        oldNode.insertBefore(matchedOldChild, oldChild || null);
                        const currentIndex = oldChildren.indexOf(matchedOldChild);
                        oldChildren.splice(currentIndex, 1);
                        oldChildren.splice(i, 0, matchedOldChild);
                        oldChild = matchedOldChild;
                    }
                }

                if (!oldChild) {
                    oldNode.appendChild(newChild.cloneNode(true));
                } else {
                    updateNode(oldChild, newChild);
                }
            }

            while (oldNode.childNodes.length > newChildren.length) {
                oldNode.removeChild(oldNode.lastChild);
            }
        };

        const oldChildren = Array.from(targetNode.childNodes);
        const newChildren = Array.from(tempDiv.childNodes);
        const max = Math.max(oldChildren.length, newChildren.length);
        
        for (let i = 0; i < max; i++) {
            if (!oldChildren[i] && newChildren[i]) {
                targetNode.appendChild(newChildren[i].cloneNode(true));
            } else if (oldChildren[i] && !newChildren[i]) {
                targetNode.removeChild(oldChildren[i]);
            } else {
                updateNode(oldChildren[i], newChildren[i]);
            }
        }
    },

    parseOFX: (ofxString) => {
        const balMatch = ofxString.match(/<LEDGERBAL>[\s\S]*?<BALAMT>(.*?)(?:\r|\n|<|$)/);
        const balance = balMatch ? parseFloat(balMatch[1].replace(',', '.')) : null;

        const dtStartMatch = ofxString.match(/<DTSTART>(.*?)(?:\r|\n|<|$)/);
        const dtEndMatch = ofxString.match(/<DTEND>(.*?)(?:\r|\n|<|$)/);
        
        const parseDate = (raw) => {
            if (!raw) return null;
            const clean = raw.trim();
            if (clean.length >= 8) return `${clean.substring(0,4)}-${clean.substring(4,6)}-${clean.substring(6,8)}`;
            return null;
        };

        const dtStart = parseDate(dtStartMatch ? dtStartMatch[1] : null);
        const dtEnd = parseDate(dtEndMatch ? dtEndMatch[1] : null);

        const transactions = [];
        const trnRegex = /<STMTTRN>([\s\S]*?)<\/STMTTRN>/g;
        let match;

        const cleanDescriptionAndMethod = (raw) => {
            let cleaned = raw;
            let method = 'Transferência'; 
            
            if (/pix/i.test(cleaned)) method = 'Pix';
            else if (/cartao|cartão|compra/i.test(cleaned)) method = 'Cartão de Débito';
            else if (/ted|doc/i.test(cleaned)) method = 'Transferência';
            else if (/saque|banco24h/i.test(cleaned)) method = 'Dinheiro';

            cleaned = cleaned.replace(/Transfer[êe]ncia enviada pelo Pix[\s-]*|Transfer[êe]ncia recebida pelo Pix[\s-]*|PIX TRANSF[\s-]*|PIX[\s-]*|COMPRA CARTAO[\s-]*|COMPRA CARTÃO[\s-]*/i, '').trim();

            const parts = cleaned.split(' - ');
            let mainDesc = parts[0].trim();

            if(mainDesc.length > 0) {
                mainDesc = mainDesc.charAt(0).toUpperCase() + mainDesc.slice(1).toLowerCase();
            }

            return { desc: mainDesc || 'Lançamento Bancário', method, rawDetails: raw };
        };
        
        while ((match = trnRegex.exec(ofxString)) !== null) {
            const trnBlock = match[1];
            
            const typeMatch = trnBlock.match(/<TRNTYPE>(.*?)(?:\r|\n|<|$)/);
            const dateMatch = trnBlock.match(/<DTPOSTED>(.*?)(?:\r|\n|<|$)/);
            const amountMatch = trnBlock.match(/<TRNAMT>(.*?)(?:\r|\n|<|$)/);
            const memoMatch = trnBlock.match(/<MEMO>(.*?)(?:\r|\n|<|$)/);
            const nameMatch = trnBlock.match(/<NAME>(.*?)(?:\r|\n|<|$)/);

            let descBanco = '';
            if (nameMatch && nameMatch[1]) descBanco += nameMatch[1].trim();
            if (memoMatch && memoMatch[1]) descBanco += (descBanco ? ' - ' : '') + memoMatch[1].trim();

            const parsedDate = parseDate(dateMatch ? dateMatch[1] : null) || new Date().toISOString().split('T')[0];
            const rawAmount = amountMatch ? parseFloat(amountMatch[1].replace(',', '.')) : 0;

            const cleanedData = cleanDescriptionAndMethod(descBanco);

            transactions.push({
                tipo: rawAmount > 0 || (typeMatch && typeMatch[1].trim() === 'CREDIT') ? 'receita' : 'despesa',
                data: parsedDate,
                valor: Math.abs(rawAmount),
                desc: cleanedData.desc,
                formaPagamento: cleanedData.method,
                observacao: cleanedData.rawDetails,
                isOFX: true
            });
        }
        
        return { transactions, dtStart, dtEnd, balance };
    }
};