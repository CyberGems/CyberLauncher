import ts from 'typescript';

const UI_FIELDS = new Set(['title', 'aria-label', 'aria-description', 'aria-valuetext', 'ariaLabel', 'placeholder', 'alt', 'label', 'description', 'message', 'noResults', 'emptyMessage']);
// Visible brands, protocol names, units and shortcut chips are language-neutral.
// Accessible attributes still go through the catalog, including brand names.
const NEUTRAL_TEXT = new Set(['Cyber', 'Launcher', 'CyberLauncher', 'CyberManager', 'CyberBot', 'UWP', 'CMD', 'PowerShell', 'x64', 'ms', 's', 'min', 'h', 'm', 'v', 'Dev']);
const SHORTCUT = /^(?:\(?\s*)?(?:(?:Ctrl|Alt|Shift)\+)+(?:[A-Z0-9]|F\d{1,2}|Tab|Esc)(?:\s*\)?)?$|^(?:F\d{1,2}|Tab|Esc)$/;
const unwrap = (node) => {
  while (node && (ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node))) node = node.expression;
  return node;
};

/** Finite conditional arguments are keys, not arbitrary dynamic expressions. */
export function literalTranslationKeys(node) {
  node = unwrap(node);
  if (!node) return [];
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return [node];
  if (ts.isConditionalExpression(node)) return [...literalTranslationKeys(node.whenTrue), ...literalTranslationKeys(node.whenFalse)];
  return [];
}

export function isLiteralKeyExpression(node) {
  node = unwrap(node);
  if (!node) return false;
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return true;
  if (ts.isConditionalExpression(node)) return isLiteralKeyExpression(node.whenTrue) && isLiteralKeyExpression(node.whenFalse);
  return false;
}

/**
 * Dynamic keys are accepted only through reviewed conventions: identifiers or
 * properties named *Key(s), or templates built from a finite source family.
 */
export function reviewedDynamicKey(node, templatePrefixes = new Set()) {
  node = unwrap(node);
  if (!node) return false;
  if (isLiteralKeyExpression(node)) return true;
  if (ts.isConditionalExpression(node)) {
    return reviewedDynamicKey(node.whenTrue, templatePrefixes) && reviewedDynamicKey(node.whenFalse, templatePrefixes);
  }
  if (ts.isTemplateExpression(node)) {
    return node.templateSpans.length === 1
      && node.templateSpans[0].literal.text === ''
      && templatePrefixes.has(node.head.text);
  }
  if (ts.isIdentifier(node)) return node.text.length > 3 && /(?:Key|Keys)$/i.test(node.text);
  if (ts.isPropertyAccessExpression(node)) return /(?:Key|Keys)$/i.test(node.name.text);
  if (ts.isElementAccessExpression(node)) return reviewedDynamicKey(node.expression, templatePrefixes);
  return false;
}

function binding(name, from) {
  // Resolve only lexical variable initializers. Do not guess at arbitrary calls,
  // object mutations, props or runtime data flowing through a component.
  for (let scope = from.parent; scope; scope = scope.parent) {
    if (!ts.isBlock(scope) && !ts.isSourceFile(scope)) continue;
    for (const statement of scope.statements) {
      if (!ts.isVariableStatement(statement)) continue;
      for (const declaration of statement.declarationList.declarations) {
        if (ts.isIdentifier(declaration.name) && declaration.name.text === name) return declaration.initializer;
      }
    }
  }
}

export function uiStrings(node, seen = new Set()) {
  node = unwrap(node);
  if (!node || seen.has(node)) return [];
  seen = new Set(seen).add(node);
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return [node];
  if (ts.isIdentifier(node)) return uiStrings(binding(node.text, node), seen);
  if (ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.expression)) {
    const object = unwrap(binding(node.expression.text, node));
    if (object && ts.isObjectLiteralExpression(object)) {
      const property = object.properties.find((entry) => ts.isPropertyAssignment(entry) && entry.name.text === node.name.text);
      if (property) return uiStrings(property.initializer, seen);
    }
  }
  if (ts.isConditionalExpression(node)) return [...uiStrings(node.whenTrue, seen), ...uiStrings(node.whenFalse, seen)];
  if (ts.isBinaryExpression(node) && [ts.SyntaxKind.PlusToken, ts.SyntaxKind.BarBarToken,
    ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.QuestionQuestionToken].includes(node.operatorToken.kind)) {
    return [...uiStrings(node.left, seen), ...uiStrings(node.right, seen)];
  }
  if (ts.isTemplateExpression(node)) return [node.head, ...node.templateSpans.flatMap((span) => [...uiStrings(span.expression, seen), span.literal])];
  if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)
    && ['toUpperCase', 'toLowerCase', 'trim', 'toLocaleUpperCase', 'toLocaleLowerCase'].includes(node.expression.name.text)) {
    return uiStrings(node.expression.expression, seen);
  }
  return [];
}

export function neutral(text, attribute) {
  const value = text.replace(/&(?:#\d+|#x[\da-f]+|\w+);/gi, '').trim();
  if (!/\p{L}/u.test(value)) return true;
  if (SHORTCUT.test(value)) return true;
  if (/^(?:Ctrl|Alt|Shift)\+$/.test(value)) return true; // Template shortcut prefix.
  if (attribute) return false;
  return NEUTRAL_TEXT.has(value) || /^\d+\s*(?:GB|MB|KB|ms|s|m|h|min)$/.test(value)
    || /^© \d{4} CyberGems$/.test(value);
}

/** Reviewed finite tables are checked even when t() receives a variable key. */
export function rendererReferences(source) {
  const keys = [];
  const keyNodes = new Set();
  const add = (node) => {
    if (node && ts.isStringLiteral(node)) { keys.push(node); keyNodes.add(node); }
  };
  function visit(node) {
    if (ts.isPropertyAccessExpression(node) && ts.isElementAccessExpression(node.expression)
      && ts.isIdentifier(node.expression.expression) && node.expression.expression.text === 'translations') {
      keys.push({ text: node.name.text, getStart: () => node.getStart(source) });
    }
    if (ts.isElementAccessExpression(node) && ts.isElementAccessExpression(node.expression)
      && ts.isIdentifier(node.expression.expression) && node.expression.expression.text === 'translations') {
      for (const literal of literalTranslationKeys(node.argumentExpression)) add(literal);
    }
    if (ts.isPropertyAssignment(node)) {
      const name = node.name.text;
      if (/Key$/.test(name ?? '')) add(node.initializer);
      let owner = node.parent;
      while (owner && !ts.isVariableDeclaration(owner) && !ts.isFunctionLike(owner)) owner = owner.parent;
      const table = owner && ts.isVariableDeclaration(owner) ? owner.name.getText(source) : '';
      if ((/Keys$/i.test(table) || table === 'namedPhrases')
        || (table === 'cyberBotPhrases' && name === 'key')) add(node.initializer);
      if (table === 'namedPhrases' && (ts.isIdentifier(node.name) || ts.isStringLiteral(node.name))) {
        keys.push({ text: node.name.text, getStart: () => node.name.getStart(source) });
      }
    }
    // Special zero/one phrase variants are returned by the reviewed phrase helper.
    if (ts.isReturnStatement(node) && source.fileName.replaceAll('\\', '/').endsWith('/cyberBotPhrases.ts')) {
      for (const literal of literalTranslationKeys(node.expression)) if (literal.text.startsWith('cyberbot_')) add(literal);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return { keys, keyNodes };
}

/** Derive finite families from their source IDs, never from surviving catalog keys. */
export function sourceKeyFamilies(source) {
  const keys = [];
  const templatePrefixes = new Set();
  const constants = new Map();
  function collect(node) {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer && ts.isStringLiteral(node.initializer)) {
      constants.set(node.name.text, node.initializer.text);
    }
    ts.forEachChild(node, collect);
  }
  collect(source);
  function visit(node) {
    if (source.fileName.replaceAll('\\', '/').endsWith('/shared/defaultApps.ts') && ts.isObjectLiteralExpression(node)) {
      const id = node.properties.find((property) => ts.isPropertyAssignment(property) && property.name.text === 'id');
      if (id && ts.isNumericLiteral(id.initializer)) {
        keys.push({ key: `starter_app_${id.initializer.text}`, node: id.initializer });
        templatePrefixes.add('starter_app_');
      }
    }
    if (ts.isTypeAliasDeclaration(node) && node.name.text === 'PowerConfirmAction' && ts.isUnionTypeNode(node.type)) {
      for (const member of node.type.types) if (ts.isLiteralTypeNode(member) && ts.isStringLiteral(member.literal)) {
        keys.push({ key: `power_action_${member.literal.text}`, node: member.literal });
      }
      templatePrefixes.add('power_action_');
    }
    if (ts.isVariableDeclaration(node) && /_CATEGORY_PRESETS$/.test(node.name.getText(source))) {
      const array = unwrap(node.initializer);
      if (array && ts.isArrayLiteralExpression(array)) for (const object of array.elements) {
        if (!ts.isObjectLiteralExpression(object)) continue;
        for (const property of object.properties) if (ts.isPropertyAssignment(property) && property.name.text === 'id') {
          const value = property.initializer;
          const id = ts.isStringLiteral(value) ? value.text : ts.isIdentifier(value) ? constants.get(value.text) : undefined;
          if (id) keys.push({ key: `cat_${id}`, node: value });
        }
      }
      templatePrefixes.add('cat_');
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return { keys, templatePrefixes };
}

export function rendererUiLiterals(source, keyNodes) {
  const findings = [];
  const reported = new Set();
  function check(node, attribute, where) {
    if (keyNodes.has(node) || neutral(node.text, attribute) || reported.has(node)) return;
    reported.add(node);
    findings.push({ node, where, text: node.text.trim() });
  }
  function visit(node) {
    if (ts.isJsxElement(node) && ['style', 'script'].includes(node.openingElement.tagName.getText(source))) return;
    if (ts.isJsxText(node)) check(node, false, 'JSX text');
    if (ts.isJsxAttribute(node) && UI_FIELDS.has(node.name.getText(source)) && node.initializer) {
      const value = ts.isJsxExpression(node.initializer) ? node.initializer.expression : node.initializer;
      for (const literal of uiStrings(value)) check(literal, true, node.name.getText(source));
    }
    if (ts.isJsxExpression(node) && !ts.isJsxAttribute(node.parent)) {
      for (const literal of uiStrings(node.expression)) check(literal, false, 'JSX expression');
    }
    if (ts.isPropertyAssignment(node) && UI_FIELDS.has(node.name.text)) {
      for (const literal of uiStrings(node.initializer)) check(literal, false, `UI property ${node.name.text}`);
    }
    if (ts.isBindingElement(node) && ts.isIdentifier(node.name) && UI_FIELDS.has(node.name.text) && node.initializer) {
      for (const literal of uiStrings(node.initializer)) check(literal, false, `default ${node.name.text}`);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return findings;
}
