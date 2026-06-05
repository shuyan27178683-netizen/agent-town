// Static manifest of utopia asset styles and items.
// Source: /digital asset/ folder — styles = subdirectories, items = PNG filenames without extension.
// Update this file when new assets are added to the folder.
export const UTOPIA_ASSETS: Record<string, string[]> = {
  '8-Bit Arcade': ['Arcade Machine', 'NES Controller Rug', 'Pac-Man Statue', 'gold'],
  'Cyberpunk': ['Cabinet', 'Ventilation opening', 'billboard', 'streetlight'],
  'Dark Gothic': ['Fence', 'Gargoyle', 'Red Rose', 'candlestick holder'],
  'Post-Apocalyptic': ['Abandoned car shell', 'Gas mask', 'Rusty iron bucket', 'tent'],
  'Zen Garden': ['Bamboo', 'Karesansui', 'Stone lanterns', 'Torii'],
};

export const UTOPIA_STYLES = Object.keys(UTOPIA_ASSETS);
