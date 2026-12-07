export const JOIN_CODE_CHARACTERS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export function generateJoinCode(random: () => number = Math.random): string {
  return Array.from({ length: 8 }, () => {
    const index = Math.floor(random() * JOIN_CODE_CHARACTERS.length);
    return JOIN_CODE_CHARACTERS[index];
  }).join('');
}
