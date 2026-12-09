export const groups = [['phim-bo', 'Phim bộ'], ['phim-le', 'Phim lẻ'], ['hoat-hinh', 'Hoạt hình'], ['tv-shows', 'TV Shows']] as const;
export const genres = [['hanh-dong', 'Hành động'], ['tinh-cam', 'Tình cảm'], ['hai-huoc', 'Hài hước'], ['kinh-di', 'Kinh dị'], ['vien-tuong', 'Viễn tưởng'], ['co-trang', 'Cổ trang'], ['hinh-su', 'Hình sự'], ['phieu-luu', 'Phiêu lưu']] as const;
export const countries = [['trung-quoc', 'Trung Quốc'], ['han-quoc', 'Hàn Quốc'], ['nhat-ban', 'Nhật Bản'], ['au-my', 'Âu Mỹ'], ['thai-lan', 'Thái Lan'], ['viet-nam', 'Việt Nam']] as const;
export const catalogs = { 'danh-sach': [['phim-moi-cap-nhat', 'Phim mới cập nhật'], ...groups, ['anime', 'Anime cuồng nhiệt'], ['bom-tan-au-my', 'Bom tấn Âu Mỹ']], 'the-loai': genres, 'quoc-gia': countries } as const;
export type CatalogKind = keyof typeof catalogs;
