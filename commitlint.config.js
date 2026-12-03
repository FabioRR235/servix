module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [
      2,
      'always',
      ['feat', 'fix', 'refactor', 'style', 'docs', 'chore', 'test', 'ci'],
    ],
  },
  helpUrl:
    '\n📖 Tipos válidos: feat | fix | refactor | style | docs | chore | test | ci\n✅ Exemplo: feat: adiciona tela de agendamento\n',
};