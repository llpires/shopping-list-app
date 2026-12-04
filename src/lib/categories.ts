// Categorias pré-definidas para auto-categorização
export const DEFAULT_CATEGORIES = [
  { name: 'Frutas & Verduras', icon: '🥦', color: '#4caf50', keywords: ['fruta', 'verdura', 'legume', 'salada', 'tomate', 'cebola', 'alho', 'cenoura', 'batata', 'maçã', 'banana', 'laranja', 'limão', 'alface', 'couve', 'brócolis'] },
  { name: 'Carnes & Peixes', icon: '🥩', color: '#f44336', keywords: ['carne', 'frango', 'peixe', 'bife', 'hambúrguer', 'linguiça', 'bacon', 'presunto', 'mortadela', 'salame', 'camarão', 'bacalhau', 'tilápia', 'salmão'] },
  { name: 'Laticínios & Ovos', icon: '🥛', color: '#ffeb3b', keywords: ['leite', 'queijo', 'iogurte', 'manteiga', 'requeijão', 'cream cheese', 'ovos', 'gemada', 'nata', 'ricota', 'cottage'] },
  { name: 'Padaria', icon: '🍞', color: '#ff9800', keywords: ['pão', 'pão de forma', 'bisnaga', 'baguete', 'croissant', 'bolo', 'bolacha', 'biscoito', 'torrada', 'wrap'] },
  { name: 'Mercearia', icon: '🛒', color: '#795548', keywords: ['arroz', 'feijão', 'macarrão', 'farinha', 'açúcar', 'sal', 'óleo', 'azeite', 'vinagre', 'molho', 'catchup', 'mostarda', 'maionese', 'enlatado', 'conserva', 'atum', 'sardinha', 'milho', 'ervilha', 'palmito', 'azeitona'] },
  { name: 'Bebidas', icon: '🥤', color: '#2196f3', keywords: ['água', 'refrigerante', 'suco', 'cerveja', 'vinho', 'café', 'chá', 'achocolatado', 'isotônico', 'energético', 'coconut', 'coco'] },
  { name: 'Limpeza', icon: '🧽', color: '#9c27b0', keywords: ['detergente', 'sabão', 'amaciante', 'desinfetante', 'alvejante', 'limpa', 'esponja', 'saco de lixo', 'papel higiênico', 'papel toalha', 'guardanapo'] },
  { name: 'Higiene & Beleza', icon: '🧴', color: '#e91e63', keywords: ['shampoo', 'condicionador', 'sabonete', 'creme', 'desodorante', 'pasta de dente', 'escova', 'fio dental', 'absorvente', 'fralda', 'lenço umedecido', 'protetor solar', 'perfume', 'maquiagem'] },
  { name: 'Congelados', icon: '🧊', color: '#00bcd4', keywords: ['congelado', 'sorvete', 'pizza', 'lasanha', 'nuggets', 'batata frita', 'legumes congelados', 'polpa', 'açai'] },
  { name: 'Pet Shop', icon: '🐕', color: '#607d8b', keywords: ['ração', 'petisco', 'areia', 'gato', 'cachorro', 'shampoo pet', 'vermífugo', 'antipulgas'] },
  { name: 'Outros', icon: '📦', color: '#9e9e9e', keywords: [] }
] as const

export type Category = typeof DEFAULT_CATEGORIES[number]

// Função para categorizar automaticamente baseado no nome do item
export function autoCategorize(itemName: string): Category {
  const normalized = itemName.toLowerCase().trim()
  
  for (const category of DEFAULT_CATEGORIES) {
    for (const keyword of category.keywords) {
      if (normalized.includes(keyword.toLowerCase())) {
        return category
      }
    }
  }
  
  return DEFAULT_CATEGORIES[DEFAULT_CATEGORIES.length - 1] // 'Outros'
}

// Obter categoria por nome
export function getCategoryByName(name: string): Category | undefined {
  return DEFAULT_CATEGORIES.find(c => c.name === name)
}

// Todas as categorias ordenadas
export function getAllCategories(): Category[] {
  return [...DEFAULT_CATEGORIES]
}