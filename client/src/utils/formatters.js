export const toPersianDigits = (n) => {
  if (n === null || n === undefined) return '';
  const persianMap = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return n.toString().replace(/\d/g, (d) => persianMap[d]);
};

export const formatPrice = (price) => {
  if (price === null || price === undefined) return '۰ تومان';
  const formatted = Number(price).toLocaleString('fa-IR');
  return `${formatted} تومان`;
};

export const formatNumber = (num) => {
  if (num === null || num === undefined) return '۰';
  return Number(num).toLocaleString('fa-IR');
};
