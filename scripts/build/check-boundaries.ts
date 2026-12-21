import { isBuiltin } from 'node:module';
import { dirname, relative, resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const allowed: Record<string, string[]> = {
  protocol: [], 'agent-core': ['protocol'], 'web-ui': ['protocol', 'agent-core'], 'host-server': ['protocol', 'agent-core'],
};
const violations: string[] = [];
for (const [name, dependencies] of Object.entries(allowed)) {
  const root = resolve('packages', name, 'src');
  for (const file of ts.sys.readDirectory(root, ['.ts', '.tsx', '.mts', '.js', '.mjs'])) {
    const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
    function check(specifier: string, at: ts.Node) {
      const local = specifier.startsWith('.') || specifier.startsWith('/');
      const target = resolve(dirname(file), specifier);
      const pure = name === 'protocol' || name === 'agent-core';
      const ok = local
        ? target.startsWith(root + '/') || name === 'host-server' && target.startsWith(resolve('runtimes') + '/')
        : specifier.startsWith('@agent-yard/')
          ? dependencies.some(pkg => specifier === '@agent-yard/' + pkg)
          : name === 'agent-core' && (specifier === 'diff' || specifier === 'shell-quote') ||
          !pure && (name === 'host-server' ? !/^react(?:-dom)?(\/|$)/.test(specifier) : !isBuiltin(specifier));
      if (!ok) violations.push(relative(process.cwd(), file) + ':' +
        (source.getLineAndCharacterOfPosition(at.getStart()).line + 1) + ' → ' + specifier);
    }
    function visit(node: ts.Node) {
      const specifier = ts.isImportDeclaration(node) || ts.isExportDeclaration(node) ? node.moduleSpecifier
        : ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) ? node.argument.literal
        : ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
          ts.isIdentifier(node.expression) && node.expression.text === 'require') ? node.arguments[0] : undefined;
      if (specifier && ts.isStringLiteralLike(specifier)) check(specifier.text, specifier);
      ts.forEachChild(node, visit);
    }
    visit(source);
  }
}
if (violations.length) throw new Error('Invalid package dependencies\n' + violations.join('\n'));
console.log('Package boundaries OK');
