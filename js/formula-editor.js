const FormulaEditor = (function() {
    let state = {
        tokens: [],
        history: [],
        historyIndex: -1,
        independentVar: 'x',
        previewContainer: null
    };

    const TOKEN_TYPES = {
        NUMBER: 'number',
        VARIABLE: 'variable',
        OPERATOR: 'operator',
        PAREN: 'paren',
        FUNCTION: 'function',
        FRAC: 'frac',
        SQRT: 'sqrt',
        POWER: 'power',
        SUM: 'sum',
        INT: 'int',
        LIMIT: 'limit',
        DIFF: 'diff'
    };

    const FUNCTION_MAP = {
        'sin': { latex: '\\sin', js: 'sin' },
        'cos': { latex: '\\cos', js: 'cos' },
        'tan': { latex: '\\tan', js: 'tan' },
        'asin': { latex: '\\arcsin', js: 'asin' },
        'acos': { latex: '\\arccos', js: 'acos' },
        'atan': { latex: '\\arctan', js: 'atan' },
        'sinh': { latex: '\\sinh', js: 'sinh' },
        'cosh': { latex: '\\cosh', js: 'cosh' },
        'tanh': { latex: '\\tanh', js: 'tanh' },
        'log': { latex: '\\log', js: 'log' },
        'ln': { latex: '\\ln', js: 'ln' },
        'exp': { latex: 'e', js: 'exp' },
        'abs': { latex: '\\left|', js: 'abs' },
        'sqrt': { latex: '\\sqrt', js: 'sqrt' }
    };

    function init(previewContainer) {
        state.previewContainer = previewContainer;
        state.tokens = [];
        state.history = [];
        state.historyIndex = -1;
        saveState();
        render();
    }

    function setIndependentVar(varName) {
        state.independentVar = varName;
    }

    function getIndependentVar() {
        return state.independentVar;
    }

    function insertToken(type, value, extra = {}) {
        const token = { type, value, ...extra };
        state.tokens.push(token);
        saveState();
        render();
    }

    function insertNumber(num) {
        if (state.tokens.length > 0) {
            const last = state.tokens[state.tokens.length - 1];
            if (last.type === TOKEN_TYPES.NUMBER) {
                if (num === '.' && last.value.includes('.')) return;
                last.value += num;
                saveState();
                render();
                return;
            }
        }
        insertToken(TOKEN_TYPES.NUMBER, num);
    }

    function insertVariable(name) {
        insertToken(TOKEN_TYPES.VARIABLE, name);
    }

    function insertOperator(op) {
        insertToken(TOKEN_TYPES.OPERATOR, op);
    }

    function insertParen(paren) {
        insertToken(TOKEN_TYPES.PAREN, paren);
    }

    function insertFunction(name) {
        if (name === 'sqrt') {
            insertToken(TOKEN_TYPES.SQRT, 'sqrt', { hasArg: true });
        } else if (name === 'frac') {
            insertToken(TOKEN_TYPES.FRAC, 'frac', { numerator: [], denominator: [], state: 'num' });
        } else if (name === '^') {
            insertToken(TOKEN_TYPES.POWER, '^', { exponent: [] });
        } else if (name === 'sum') {
            insertToken(TOKEN_TYPES.SUM, 'sum', { lower: [], upper: [], body: [] });
        } else if (name === 'int') {
            insertToken(TOKEN_TYPES.INT, 'int', { lower: [], upper: [], body: [] });
        } else if (name === 'lim') {
            insertToken(TOKEN_TYPES.LIMIT, 'lim', { approach: [], body: [] });
        } else if (name === 'diff') {
            insertToken(TOKEN_TYPES.DIFF, 'diff', { body: [], variable: state.independentVar });
        } else if (name === 'abs') {
            insertToken(TOKEN_TYPES.FUNCTION, 'abs', { hasArg: true });
        } else if (name === 'exp') {
            insertToken(TOKEN_TYPES.FUNCTION, 'exp', { hasArg: false, isExp: true });
        } else {
            insertToken(TOKEN_TYPES.FUNCTION, name, { hasArg: true });
        }
    }

    function backspace() {
        if (state.tokens.length === 0) return;
        
        const last = state.tokens[state.tokens.length - 1];
        
        if (last.type === TOKEN_TYPES.NUMBER && last.value.length > 1) {
            last.value = last.value.slice(0, -1);
        } else {
            state.tokens.pop();
        }
        
        saveState();
        render();
    }

    function clear() {
        state.tokens = [];
        saveState();
        render();
    }

    function saveState() {
        const snapshot = JSON.stringify(state.tokens);
        
        state.history = state.history.slice(0, state.historyIndex + 1);
        state.history.push(snapshot);
        state.historyIndex = state.history.length - 1;
        
        if (state.history.length > 50) {
            state.history.shift();
            state.historyIndex--;
        }
    }

    function undo() {
        if (state.historyIndex > 0) {
            state.historyIndex--;
            state.tokens = JSON.parse(state.history[state.historyIndex]);
            render();
        }
    }

    function redo() {
        if (state.historyIndex < state.history.length - 1) {
            state.historyIndex++;
            state.tokens = JSON.parse(state.history[state.historyIndex]);
            render();
        }
    }

    function canUndo() {
        return state.historyIndex > 0;
    }

    function canRedo() {
        return state.historyIndex < state.history.length - 1;
    }

    function getLatex() {
        if (state.tokens.length === 0) return '';
        return tokensToLatex(state.tokens);
    }

    function getExpression() {
        if (state.tokens.length === 0) return '';
        return tokensToExpression(state.tokens);
    }

    function tokensToLatex(tokens) {
        let latex = '';
        
        for (let i = 0; i < tokens.length; i++) {
            const token = tokens[i];
            const prev = i > 0 ? tokens[i - 1] : null;
            const next = i < tokens.length - 1 ? tokens[i + 1] : null;
            
            switch (token.type) {
                case TOKEN_TYPES.NUMBER:
                    latex += token.value;
                    break;
                    
                case TOKEN_TYPES.VARIABLE:
                    if (token.value === 'pi') {
                        latex += '\\pi';
                    } else if (token.value === 'e') {
                        latex += 'e';
                    } else if (token.value === 'θ') {
                        latex += '\\theta';
                    } else {
                        latex += token.value;
                    }
                    break;
                    
                case TOKEN_TYPES.OPERATOR:
                    if (token.value === '*') {
                        latex += ' \\cdot ';
                    } else if (token.value === '-') {
                        latex += ' - ';
                    } else if (token.value === '+') {
                        latex += ' + ';
                    } else if (token.value === '/') {
                        latex += ' / ';
                    }
                    break;
                    
                case TOKEN_TYPES.PAREN:
                    if (token.value === '(') {
                        latex += '\\left(';
                    } else {
                        latex += '\\right)';
                    }
                    break;
                    
                case TOKEN_TYPES.FUNCTION:
                    if (token.value === 'abs') {
                        latex += '\\left|';
                        let depth = 1;
                        let j = i + 1;
                        for (; j < tokens.length && depth > 0; j++) {
                            if (tokens[j].type === TOKEN_TYPES.FUNCTION && tokens[j].value === 'abs') {
                                depth++;
                            }
                        }
                        latex += '\\right|';
                    } else if (token.isExp) {
                        latex += 'e';
                    } else {
                        const funcInfo = FUNCTION_MAP[token.value];
                        if (funcInfo) {
                            latex += funcInfo.latex;
                            if (token.hasArg) {
                                latex += '\\left(';
                            }
                        }
                    }
                    break;
                    
                case TOKEN_TYPES.SQRT:
                    latex += '\\sqrt{';
                    latex += tokensToLatex(token.body || []);
                    latex += '}';
                    break;
                    
                case TOKEN_TYPES.POWER:
                    latex += '^{';
                    latex += tokensToLatex(token.exponent || []);
                    latex += '}';
                    break;
                    
                case TOKEN_TYPES.FRAC:
                    latex += '\\frac{';
                    latex += tokensToLatex(token.numerator || []);
                    latex += '}{';
                    latex += tokensToLatex(token.denominator || []);
                    latex += '}';
                    break;
                    
                case TOKEN_TYPES.SUM:
                    latex += '\\sum';
                    if (token.lower && token.lower.length > 0) {
                        latex += '_{' + tokensToLatex(token.lower) + '}';
                    }
                    if (token.upper && token.upper.length > 0) {
                        latex += '^{' + tokensToLatex(token.upper) + '}';
                    }
                    break;
                    
                case TOKEN_TYPES.INT:
                    latex += '\\int';
                    if (token.lower && token.lower.length > 0) {
                        latex += '_{' + tokensToLatex(token.lower) + '}';
                    }
                    if (token.upper && token.upper.length > 0) {
                        latex += '^{' + tokensToLatex(token.upper) + '}';
                    }
                    break;
                    
                case TOKEN_TYPES.LIMIT:
                    latex += '\\lim';
                    if (token.approach && token.approach.length > 0) {
                        latex += '_{' + tokensToLatex(token.approach) + '}';
                    }
                    break;
                    
                case TOKEN_TYPES.DIFF:
                    latex += '\\frac{d}{d' + (token.variable || 'x') + '}';
                    break;
            }
        }
        
        return latex;
    }

    function tokensToExpression(tokens) {
        let expr = '';
        
        for (let i = 0; i < tokens.length; i++) {
            const token = tokens[i];
            
            switch (token.type) {
                case TOKEN_TYPES.NUMBER:
                    expr += token.value;
                    break;
                    
                case TOKEN_TYPES.VARIABLE:
                    if (token.value === 'pi') {
                        expr += 'pi';
                    } else if (token.value === 'e') {
                        expr += 'E';
                    } else if (token.value === 'θ') {
                        expr += 'theta';
                    } else {
                        expr += token.value;
                    }
                    break;
                    
                case TOKEN_TYPES.OPERATOR:
                    expr += token.value;
                    break;
                    
                case TOKEN_TYPES.PAREN:
                    expr += token.value;
                    break;
                    
                case TOKEN_TYPES.FUNCTION:
                    if (token.value === 'abs') {
                        expr += 'abs(';
                    } else if (token.isExp) {
                        expr += 'exp(';
                        if (i + 1 < tokens.length) {
                            const next = tokens[i + 1];
                            if (next.type === TOKEN_TYPES.POWER) {
                                i++;
                                expr += tokensToExpression(next.exponent || []);
                            }
                        }
                        expr += ')';
                    } else {
                        expr += token.value + '(';
                    }
                    break;
                    
                case TOKEN_TYPES.SQRT:
                    expr += 'sqrt(';
                    expr += tokensToExpression(token.body || []);
                    expr += ')';
                    break;
                    
                case TOKEN_TYPES.POWER:
                    expr += '**(';
                    expr += tokensToExpression(token.exponent || []);
                    expr += ')';
                    break;
                    
                case TOKEN_TYPES.FRAC:
                    expr += '(';
                    expr += tokensToExpression(token.numerator || []);
                    expr += ')/(';
                    expr += tokensToExpression(token.denominator || []);
                    expr += ')';
                    break;
                    
                case TOKEN_TYPES.SUM:
                case TOKEN_TYPES.INT:
                case TOKEN_TYPES.LIMIT:
                case TOKEN_TYPES.DIFF:
                    break;
            }
        }
        
        return expr;
    }

    function render() {
        if (!state.previewContainer) return;
        
        const latex = getLatex();
        
        if (!latex) {
            state.previewContainer.innerHTML = '<span class="empty">点击下方按钮构建公式</span>';
            state.previewContainer.classList.add('empty');
            return;
        }
        
        state.previewContainer.classList.remove('empty');
        
        try {
            katex.render(latex, state.previewContainer, {
                throwOnError: false,
                displayMode: false,
                output: 'html'
            });
        } catch (e) {
            state.previewContainer.textContent = latex;
        }
    }

    function getTokens() {
        return [...state.tokens];
    }

    function setTokens(tokens) {
        state.tokens = JSON.parse(JSON.stringify(tokens));
        saveState();
        render();
    }

    function isEmpty() {
        return state.tokens.length === 0;
    }

    return {
        init,
        insertNumber,
        insertVariable,
        insertOperator,
        insertParen,
        insertFunction,
        backspace,
        clear,
        undo,
        redo,
        canUndo,
        canRedo,
        getLatex,
        getExpression,
        setIndependentVar,
        getIndependentVar,
        render,
        getTokens,
        setTokens,
        isEmpty
    };
})();
