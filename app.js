const PI = Math.PI;

        function INT(d) {
            return Math.floor(d);
        }

        function jdFromDate(dd, mm, yy) {
            let a = INT((14 - mm) / 12);
            let y = yy + 4800 - a;
            let m = mm + 12 * a - 3;
            let jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045;
            if (jd < 2299161) {
                jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083;
            }
            return jd;
        }

        function jdToDate(jd) {
            let a, b, c;
            if (jd > 2299160) {
                a = jd + 32044;
                b = INT((4 * a + 3) / 146097);
                c = a - INT((b * 146097) / 4);
            } else {
                b = 0;
                c = jd + 32082;
            }
            let d = INT((4 * c + 3) / 1461);
            let e = c - INT((1461 * d) / 4);
            let m = INT((5 * e + 2) / 153);
            let day = e - INT((153 * m + 2) / 5) + 1;
            let month = m + 3 - 12 * INT(m / 10);
            let year = b * 100 + d - 4800 + INT(m / 10);
            return [day, month, year];
        }

        function getNewMoonDay(k, timeZone) {
            let T = k / 1236.85;
            let T2 = T * T;
            let T3 = T2 * T;
            let dr = PI / 180;
            let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
            Jd1 = Jd1 + 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
            let M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
            let Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
            let F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
            let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
            C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
            C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr);
            C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
            C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
            C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
            C1 = C1 + 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
            let deltat;
            if (T < -11) {
                deltat = 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3;
            } else {
                deltat = -0.000278 + 0.000265 * T + 0.000262 * T2;
            }
            let JdNew = Jd1 + C1 - deltat;
            return INT(JdNew + 0.5 + timeZone / 24);
        }

        function getSunLongitude(jdn, timeZone) {
            let T = (jdn - 2451545.5 - timeZone / 24) / 36525;
            let T2 = T * T;
            let dr = PI / 180;
            let M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
            let L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
            let DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
            DL = DL + (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M);
            let L = L0 + DL;
            L = L * dr;
            L = L - PI * 2 * (INT(L / (PI * 2)));
            return INT(L / PI * 6);
        }

        function getLunarMonth11(yy, timeZone) {
            let off = jdFromDate(31, 12, yy) - 2415021;
            let k = INT(off / 29.530588853);
            let nm = getNewMoonDay(k, timeZone);
            let sunLong = getSunLongitude(nm, timeZone);
            if (sunLong >= 9) {
                nm = getNewMoonDay(k - 1, timeZone);
            }
            return nm;
        }

        function getLeapMonthOffset(a11, timeZone) {
            let k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5);
            let last = 0;
            let i = 1;
            let arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
            do {
                last = arc;
                i++;
                arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
            } while (arc != last && i < 14);
            return i - 1;
        }

        function convertSolar2Lunar(dd, mm, yy, timeZone = 7) {
            let dayNumber = jdFromDate(dd, mm, yy);
            let k = INT((dayNumber - 2415021.076998695) / 29.530588853);
            let monthStart = getNewMoonDay(k + 1, timeZone);
            if (monthStart > dayNumber) {
                monthStart = getNewMoonDay(k, timeZone);
            }
            let a11 = getLunarMonth11(yy, timeZone);
            let b11 = a11;
            let lunarYear;
            if (a11 >= monthStart) {
                lunarYear = yy;
                a11 = getLunarMonth11(yy - 1, timeZone);
            } else {
                lunarYear = yy + 1;
                b11 = getLunarMonth11(yy + 1, timeZone);
            }
            let lunarDay = dayNumber - monthStart + 1;
            let diff = INT((monthStart - a11) / 29);
            let lunarLeap = 0;
            let lunarMonth = diff + 11;
            if (b11 - a11 > 365) {
                let leapMonthDiff = getLeapMonthOffset(a11, timeZone);
                if (diff >= leapMonthDiff) {
                    lunarMonth = diff + 10;
                    if (diff == leapMonthDiff) {
                        lunarLeap = 1;
                    }
                }
            }
            if (lunarMonth > 12) {
                lunarMonth = lunarMonth - 12;
            }
            if (lunarMonth >= 11 && diff < 4) {
                lunarYear -= 1;
            }
            return { day: lunarDay, month: lunarMonth, year: lunarYear, leap: lunarLeap, jd: dayNumber };
        }

        function convertLunar2Solar(lunarDay, lunarMonth, lunarYear, lunarLeap = 0, timeZone = 7) {
            let a11, b11;
            if (lunarMonth < 11) {
                a11 = getLunarMonth11(lunarYear - 1, timeZone);
                b11 = getLunarMonth11(lunarYear, timeZone);
            } else {
                a11 = getLunarMonth11(lunarYear, timeZone);
                b11 = getLunarMonth11(lunarYear + 1, timeZone);
            }
            let k = INT(0.5 + (a11 - 2415021.076998695) / 29.530588853);
            let off = lunarMonth - 11;
            if (off < 0) {
                off += 12;
            }
            if (b11 - a11 > 365) {
                let leapOff = getLeapMonthOffset(a11, timeZone);
                let leapMonth = leapOff - 2;
                if (leapMonth < 0) {
                    leapMonth += 12;
                }
                if (lunarLeap != 0 && lunarMonth != leapMonth) {
                    return [0, 0, 0];
                } else if (lunarLeap != 0 || off >= leapOff) {
                    off += 1;
                }
            }
            let monthStart = getNewMoonDay(k + off, timeZone);
            return jdToDate(monthStart + lunarDay - 1);
        }

        /**
         * Xác định tháng nhuận trong năm Âm lịch (trả về số tháng 1..12 hoặc 0 nếu không nhuận)
         */
        function getLeapMonthInLunarYear(lunarYear, timeZone = 7) {
            let a11 = getLunarMonth11(lunarYear - 1, timeZone);
            let b11 = getLunarMonth11(lunarYear, timeZone);
            if (b11 - a11 > 365) {
                let leapOff = getLeapMonthOffset(a11, timeZone);
                let leapMonth = leapOff - 2;
                if (leapMonth <= 0) leapMonth += 12;
                return leapMonth;
            }
            return 0;
        }

        /**
         * Tính chính xác số ngày của 1 tháng Âm lịch (29 ngày = tháng thiếu, 30 ngày = tháng đủ)
         */
        function getLunarMonthDays(lunarMonth, lunarYear, lunarLeap = 0, timeZone = 7) {
            let s1 = convertLunar2Solar(1, lunarMonth, lunarYear, lunarLeap, timeZone);
            if (s1[0] === 0) return 0;
            let s30 = convertLunar2Solar(30, lunarMonth, lunarYear, lunarLeap, timeZone);
            if (s30[0] === 0) return 29;
            let checkLunar = convertSolar2Lunar(s30[0], s30[1], s30[2], timeZone);
            return (checkLunar.day === 30 && checkLunar.month === lunarMonth && checkLunar.leap === lunarLeap) ? 30 : 29;
        }

        /**
         * Tính chính xác số ngày của 1 tháng Dương lịch (28, 29, 30, 31)
         */
        function getSolarMonthDays(month, year) {
            return new Date(year, month, 0).getDate();
        }

        /**
         * ============================================================================
         * 2. BẢNG DỮ LIỆU CAN CHI, NẠP ÂM 60 HOA GIÁP, 12 TRỰC, HOÀNG ĐẠO & KHUNG GIỜ
         * ============================================================================
         */
        const THIEN_CAN = ["Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"];
        const DIA_CHI = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"];
        const THU_TRONG_TUAN = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
        const GIO_KHUNG = [
            "23:00 - 01:00", "01:00 - 03:00", "03:00 - 05:00", "05:00 - 07:00",
            "07:00 - 09:00", "09:00 - 11:00", "11:00 - 13:00", "13:00 - 15:00",
            "15:00 - 17:00", "17:00 - 19:00", "19:00 - 21:00", "21:00 - 23:00"
        ];

        const NAP_AM_30 = [
            "Hải Trung Kim (Vàng trong biển)",
            "Lư Trung Hỏa (Lửa trong lò)",
            "Đại Lâm Mộc (Cây rừng lớn)",
            "Lộ Bàng Thổ (Đất ven đường)",
            "Kiếm Phong Kim (Vàng mũi kiếm)",
            "Sơn Đầu Hỏa (Lửa trên núi)",
            "Giản Hạ Thủy (Nước dưới khe)",
            "Thành Đầu Thổ (Đất trên thành)",
            "Bạch Lạp Kim (Vàng chân đèn)",
            "Dương Liễu Mộc (Cây dương liễu)",
            "Tuyền Trung Thủy (Nước trong suối)",
            "Ốc Thượng Thổ (Đất nóc nhà)",
            "Tích Lịch Hỏa (Lửa sấm sét)",
            "Tùng Bách Mộc (Cây tùng bách)",
            "Trường Lưu Thủy (Nước chảy dài)",
            "Sa Trung Kim (Vàng trong cát)",
            "Sơn Hạ Hỏa (Lửa dưới núi)",
            "Bình Địa Mộc (Cây đồng bằng)",
            "Bích Thượng Thổ (Đất vách tường)",
            "Kim Bạch Kim (Vàng pha bạc)",
            "Phúc Đăng Hỏa (Lửa đèn to)",
            "Thiên Hà Thủy (Nước trên trời)",
            "Đại Trạch Thổ (Đất nền nhà)",
            "Thoa Xuyến Kim (Vàng trang sức)",
            "Tang Đố Mộc (Cây dâu tằm)",
            "Đại Khê Thủy (Nước khe lớn)",
            "Sa Trung Thổ (Đất pha cát)",
            "Thiên Thượng Hỏa (Lửa trên trời)",
            "Thạch Lựu Mộc (Cây thạch lựu)",
            "Đại Hải Thủy (Nước biển lớn)"
        ];

        function getYearCanChi(lunarYear) {
            let canIdx = (lunarYear + 6) % 10;
            if (canIdx < 0) canIdx += 10;
            let chiIdx = (lunarYear + 8) % 12;
            if (chiIdx < 0) chiIdx += 12;
            let hoaGiapIdx = (lunarYear - 4) % 60;
            if (hoaGiapIdx < 0) hoaGiapIdx += 60;
            let napAm = NAP_AM_30[Math.floor(hoaGiapIdx / 2)];
            return {
                canIdx,
                chiIdx,
                name: `${THIEN_CAN[canIdx]} ${DIA_CHI[chiIdx]}`,
                napAm
            };
        }

        function getCanChiNapAmElement(canIdx, chiIdx) {
            let hoaGiapIdx = 0;
            for (let i = 0; i < 60; i++) {
                if (i % 10 === canIdx && i % 12 === chiIdx) {
                    hoaGiapIdx = i;
                    break;
                }
            }
            const napAmFull = NAP_AM_30[Math.floor(hoaGiapIdx / 2)];
            let element = "Thổ";
            if (napAmFull.includes("Kim")) element = "Kim";
            else if (napAmFull.includes("Mộc")) element = "Mộc";
            else if (napAmFull.includes("Thủy")) element = "Thủy";
            else if (napAmFull.includes("Hỏa")) element = "Hỏa";
            return { full: napAmFull, element };
        }

        const NGU_HANH_KHAC = { "Kim": "Mộc", "Mộc": "Thổ", "Thổ": "Thủy", "Thủy": "Hỏa", "Hỏa": "Kim" };
        const NGU_HANH_SINH = { "Kim": "Thủy", "Thủy": "Mộc", "Mộc": "Hỏa", "Hỏa": "Thổ", "Thổ": "Kim" };

        function evaluateNapAmRelation(birthElement, dayElement) {
            if (NGU_HANH_KHAC[dayElement] === birthElement) {
                return { status: "bad", label: `Ngày ${dayElement} khắc mệnh ${birthElement}`, score: -22 };
            }
            if (NGU_HANH_SINH[dayElement] === birthElement) {
                return { status: "good", label: `Ngày ${dayElement} tương sinh mệnh ${birthElement}`, score: 12 };
            }
            if (dayElement === birthElement) {
                return { status: "good", label: `Ngày ${dayElement} bình hòa bản mệnh`, score: 6 };
            }
            return { status: "neutral", label: `Bản mệnh ${birthElement} - Ngày ${dayElement}`, score: 0 };
        }

        function getDayCanChi(jd) {
            let canIdx = (jd + 9) % 10;
            let chiIdx = (jd + 1) % 12;
            return {
                canIdx,
                chiIdx,
                name: `${THIEN_CAN[canIdx]} ${DIA_CHI[chiIdx]}`
            };
        }

        // Bảng 12 Trực
        const TRUC_NAMES = [
            "Trực Kiến", "Trực Trừ", "Trực Mãn", "Trực Bình",
            "Trực Định", "Trực Chấp", "Trực Phá", "Trực Nguy",
            "Trực Thành", "Trực Thu", "Trực Khai", "Trực Bế"
        ];

        function getTruc(lunarMonth, dayChiIdx) {
            let monthChiIdx = (lunarMonth + 1) % 12;
            let trucIdx = (dayChiIdx - monthChiIdx + 12) % 12;
            return { idx: trucIdx, name: TRUC_NAMES[trucIdx] };
        }

        // Bảng 12 Sao Hoàng Đạo / Hắc Đạo theo ngày
        const HOANG_DAO_STARS = [
            { name: "Thanh Long", good: true },
            { name: "Minh Đường", good: true },
            { name: "Thiên Hình", good: false },
            { name: "Chu Tước", good: false },
            { name: "Kim Quỹ", good: true },
            { name: "Bảo Quang", good: true },
            { name: "Bạch Hổ", good: false },
            { name: "Ngọc Đường", good: true },
            { name: "Thiên Lao", good: false },
            { name: "Nguyên Vũ", good: false },
            { name: "Tư Mệnh", good: true },
            { name: "Câu Trận", good: false }
        ];

        const MONTH_HD_START = [0, 2, 4, 6, 8, 10, 0, 2, 4, 6, 8, 10];

        function getHoangDaoDay(lunarMonth, dayChiIdx) {
            let startChi = MONTH_HD_START[(lunarMonth - 1) % 12];
            let starIdx = (dayChiIdx - startChi + 12) % 12;
            let star = HOANG_DAO_STARS[starIdx];
            return {
                name: star.name,
                good: star.good,
                label: star.good ? `${star.name} (Hoàng Đạo)` : `${star.name} (Hắc Đạo)`
            };
        }

        // Bảng Giờ Hoàng Đạo theo Chi của Ngày
        const GIO_HD_BY_DAY_CHI = {
            0: [0, 1, 3, 6, 8, 9],
            6: [0, 1, 3, 6, 8, 9],
            1: [2, 3, 5, 8, 10, 11],
            7: [2, 3, 5, 8, 10, 11],
            2: [0, 1, 4, 5, 7, 10],
            8: [0, 1, 4, 5, 7, 10],
            3: [0, 2, 3, 6, 7, 9],
            9: [0, 2, 3, 6, 7, 9],
            4: [2, 4, 5, 8, 9, 11],
            10: [2, 4, 5, 8, 9, 11],
            5: [1, 4, 6, 7, 10, 11],
            11: [1, 4, 6, 7, 10, 11]
        };

        // Bảng giờ Sát Chủ trong ngày theo Địa Chi của ngày (Tránh khi làm đại sự)
        const GIO_SAT_CHU_MAP = {
            0: [3, 6],
            1: [4, 7],
            2: [5, 8],
            3: [6, 9],
            4: [7, 10],
            5: [8, 11],
            6: [9, 0],
            7: [10, 1],
            8: [11, 2],
            9: [0, 3],
            10: [1, 4],
            11: [2, 5]
        };

        /**
         * ============================================================================
         * 3. NHỊ THẬP BÁT TÚ (28 SAO) & HỆ THỐNG ĐẦY ĐỦ 115 CÁT TINH / HUNG TINH
         * ============================================================================
         */
        const NHI_THAP_BAT_TU = [
            { name: "Giác Mộc Giao", good: true },
            { name: "Cang Kim Long", good: false },
            { name: "Đê Thổ Lạc", good: false },
            { name: "Phòng Nhật Thố", good: true },
            { name: "Tâm Nguyệt Hồ", good: false },
            { name: "Vĩ Hỏa Hổ", good: true },
            { name: "Cơ Thủy Báo", good: true },
            { name: "Đẩu Mộc Giải", good: true },
            { name: "Ngưu Kim Ngưu", good: false },
            { name: "Nữ Thổ Bức", good: false },
            { name: "Hư Nhật Thử", good: false },
            { name: "Nguy Nguyệt Yến", good: false },
            { name: "Thất Hỏa Trư", good: true },
            { name: "Bích Thủy Du", good: true },
            { name: "Khuê Mộc Lang", good: false },
            { name: "Lâu Kim Cẩu", good: true },
            { name: "Vị Thổ Trĩ", good: true },
            { name: "Mão Nhật Kê", good: false },
            { name: "Tất Nguyệt Ô", good: true },
            { name: "Chủy Hỏa Hầu", good: false },
            { name: "Sâm Thủy Viên", good: true },
            { name: "Tỉnh Mộc Hãn", good: true },
            { name: "Quỷ Kim Dương", good: false },
            { name: "Liễu Thổ Chương", good: false },
            { name: "Tinh Nhật Mã", good: false },
            { name: "Trương Nguyệt Lộc", good: true },
            { name: "Dực Hỏa Xà", good: false },
            { name: "Chẩn Thủy Dẫn", good: true }
        ];

        function getNhiThapBatTu(jd) {
            let idx = (jd - 2451545 + 10) % 28;
            if (idx < 0) idx += 28;
            return NHI_THAP_BAT_TU[idx];
        }

        // Quy ước Can: Giáp=0, Ất=1, Bính=2, Đinh=3, Mậu=4, Kỷ=5, Canh=6, Tân=7, Nhâm=8, Quý=9
        // Quy ước Chi: Tý=0, Sửu=1, Dần=2, Mão=3, Thìn=4, Tỵ=5, Ngọ=6, Mùi=7, Thân=8, Dậu=9, Tuất=10, Hợi=11

        // Danh sách cố định Can-Chi cho Bất Tương 12 tháng
        const BAT_TUONG_BY_MONTH = [
            // T1: Bính Dần, Đinh Mão, Bính Tý, Kỷ Mão, Mậu Tý, Canh Dần, Tân Mão, Nhâm Tý, Quý Mão, Giáp Tý, Ất Sửu, Bính Thìn
            [[2,2], [3,3], [2,0], [5,3], [4,0], [6,2], [7,3], [8,0], [9,3], [0,0], [1,1], [2,4]],
            // T2: Ất Sửu, Bính Dần, Đinh Sửu, Mậu Dần, Kỷ Sửu, Canh Dần, Tân Sửu, Nhâm Dần, Quý Sửu, Giáp Dần, Ất Mão, Bính Tý
            [[1,1], [2,2], [3,1], [4,2], [5,1], [6,2], [7,1], [8,2], [9,1], [0,2], [1,3], [2,0]],
            // T3: Giáp Tý, Ất Sửu, Bính Tý, Đinh Sửu, Mậu Tý, Kỷ Sửu, Canh Tý, Nhâm Tý, Quý Sửu, Giáp Tuất, Ất Hợi, Đinh Mão
            [[0,0], [1,1], [2,0], [3,1], [4,0], [5,1], [6,0], [8,0], [9,1], [0,10], [1,11], [3,3]],
            // T4: Quý Hợi, Giáp Tý, Ất Hợi, Bính Tý, Đinh Hợi, Mậu Tý, Kỷ Hợi, Tân Hợi, Nhâm Tý, Quý Dậu, Giáp Tuất, Bính Dần
            [[9,11], [0,0], [1,11], [2,0], [3,11], [4,0], [5,11], [7,11], [8,0], [9,9], [0,10], [2,2]],
            // T5: Nhâm Tuất, Quý Hợi, Giáp Tuất, Ất Hợi, Bính Tuất, Đinh Hợi, Mậu Tuất, Canh Tuất, Tân Hợi, Nhâm Thân, Quý Dậu, Ất Sửu
            [[8,10], [9,11], [0,10], [1,11], [2,10], [3,11], [4,10], [6,10], [7,11], [8,8], [9,9], [1,1]],
            // T6: Tân Dậu, Nhâm Tuất, Quý Dậu, Giáp Tuất, Ất Dậu, Bính Tuất, Đinh Dậu, Kỷ Dậu, Canh Tuất, Tân Mùi, Nhâm Thân, Giáp Tý
            [[7,9], [8,10], [9,9], [0,10], [1,9], [2,10], [3,9], [5,9], [6,10], [7,7], [8,8], [0,0]],
            // T7: Canh Thân, Tân Dậu, Nhâm Thân, Quý Dậu, Giáp Thân, Ất Dậu, Bính Thân, Mậu Thân, Kỷ Dậu, Canh Ngọ, Tân Mùi, Quý Hợi
            [[6,8], [7,9], [8,8], [9,9], [0,8], [1,9], [2,8], [4,8], [5,9], [6,6], [7,7], [9,11]],
            // T8: Kỷ Mùi, Canh Thân, Tân Mùi, Nhâm Thân, Quý Mùi, Giáp Thân, Ất Mùi, Đinh Mùi, Mậu Thân, Kỷ Tỵ, Canh Ngọ, Nhâm Tuất
            [[5,7], [6,8], [7,7], [8,8], [9,7], [0,8], [1,7], [3,7], [4,8], [5,5], [6,6], [8,10]],
            // T9: Mậu Ngọ, Kỷ Mùi, Canh Ngọ, Tân Mùi, Nhâm Ngọ, Quý Mùi, Giáp Ngọ, Bính Ngọ, Đinh Mùi, Mậu Thìn, Kỷ Tỵ, Tân Dậu
            [[4,6], [5,7], [6,6], [7,7], [8,6], [9,7], [0,6], [2,6], [3,7], [4,4], [5,5], [7,9]],
            // T10: Đinh Tỵ, Mậu Ngọ, Kỷ Tỵ, Canh Ngọ, Tân Tỵ, Nhâm Ngọ, Quý Tỵ, Ất Tỵ, Bính Ngọ, Đinh Mão, Mậu Thìn, Canh Thân
            [[3,5], [4,6], [5,5], [6,6], [7,5], [8,6], [9,5], [1,5], [2,6], [3,3], [4,4], [6,8]],
            // T11: Bính Thìn, Đinh Tỵ, Mậu Thìn, Kỷ Tỵ, Canh Thìn, Tân Tỵ, Nhâm Thìn, Giáp Thìn, Ất Tỵ, Bính Dần, Đinh Mão, Kỷ Mùi
            [[2,4], [3,5], [4,4], [5,5], [6,4], [7,5], [8,4], [0,4], [1,5], [2,2], [3,3], [5,7]],
            // T12: Ất Mão, Bính Thìn, Đinh Mão, Mậu Thìn, Kỷ Mão, Canh Thìn, Tân Mão, Quý Mão, Giáp Thìn, Ất Sửu, Bính Dần, Mậu Ngọ
            [[1,3], [2,4], [3,3], [4,4], [5,3], [6,4], [7,3], [9,3], [0,4], [1,1], [2,2], [4,6]]
        ];

        function hasCanChiPair(pairs, canIdx, chiIdx) {
            return pairs.some(p => p[0] === canIdx && p[1] === chiIdx);
        }

        const NGOC_HAP_RULES = {
            // ================= CÁT TINH NHẬT THẦN =================
            thienDucRules: [
                { type: 'can', val: 3 },  { type: 'chi', val: 8 },  { type: 'can', val: 8 },  { type: 'can', val: 7 },
                { type: 'chi', val: 11 }, { type: 'can', val: 0 },  { type: 'can', val: 9 },  { type: 'chi', val: 2 },
                { type: 'can', val: 2 },  { type: 'can', val: 1 },  { type: 'chi', val: 5 },  { type: 'can', val: 6 }
            ],
            thienDucHopRules: [
                { type: 'can', val: 8 },  { type: 'chi', val: 5 },  { type: 'can', val: 3 },  { type: 'can', val: 2 },
                { type: 'chi', val: 2 },  { type: 'can', val: 5 },  { type: 'can', val: 4 },  { type: 'chi', val: 11 },
                { type: 'can', val: 7 },  { type: 'can', val: 6 },  { type: 'chi', val: 8 },  { type: 'can', val: 1 }
            ],
            nguyetDucCan:    [2, 0, 8, 6, 2, 0, 8, 6, 2, 0, 8, 6],
            nguyetDucHopCan: [7, 5, 3, 1, 7, 5, 3, 1, 7, 5, 3, 1],
            thienTaiChi:     [4, 6, 8, 10, 0, 2, 4, 6, 8, 10, 0, 2],
            diaTaiChi:       [5, 7, 9, 11, 1, 3, 5, 7, 9, 11, 1, 3],
            nguyetTaiChi:    [6, 5, 5, 7, 9, 11, 6, 5, 5, 7, 9, 11],
            locKhoChi:       [4, 5, 6, 7, 8, 9, 10, 11, 0, 1, 2, 3],
            thienPhuChi:     [4, 5, 6, 7, 8, 9, 10, 11, 0, 1, 2, 3],
            sinhKhiChi:      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
            thienThanhChi:   [7, 9, 11, 1, 3, 5, 7, 9, 11, 1, 3, 5],
            thienPhucCan:    [5, 4, null, 7, 9, null, 1, 0, null, 3, 2, null],
            thienHyChi:      [10, 11, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
            thienMaChi:      [6, 8, 10, 0, 2, 4, 6, 8, 10, 0, 2, 4],
            kinhTamChi:      [7, 1, 8, 2, 9, 3, 10, 4, 11, 5, 0, 6],
            amDucChi:        [9, 7, 5, 3, 1, 11, 9, 7, 5, 3, 1, 11],
            phucSinhChi:     [9, 3, 10, 4, 11, 5, 0, 6, 1, 7, 2, 8],

            // --- Nhóm 1 Cát Tinh: Tốt cho mọi việc (Chuẩn Ngọc Hạp Triều Nguyễn) ---
            thienQuyCans:    [[0,1], [0,1], [0,1], [2,3], [2,3], [2,3], [6,7], [6,7], [6,7], [8,9], [8,9], [8,9]],
            thienQuanChi:    [10, 0, 2, 4, 6, 8, 10, 0, 2, 4, 6, 8],
            nguyetAnCan:     [2, 3, 6, 5, 4, 7, 8, 9, 6, 1, 0, 7],
            nguyetKhongCan:  [8, 6, 2, 0, 8, 6, 2, 0, 8, 6, 2, 0],
            catKhanhChi:     [9, 2, 11, 4, 1, 6, 3, 8, 5, 10, 7, 0],
            uViTinhChi:      [11, 4, 1, 6, 3, 8, 5, 10, 7, 0, 9, 2],
            manDucTinhChi:   [2, 7, 4, 9, 6, 11, 8, 1, 10, 3, 0, 5],
            tueHopChi:       [1, 0, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2],
            quanNhatChi:     [3, 3, 3, 6, 6, 6, 9, 9, 9, 0, 0, 0],
            phoHoChi:        [8, 2, 9, 3, 10, 4, 11, 5, 0, 6, 1, 7],
            daiHongSaChis:   [[0,1], [0,1], [0,1], [4,5], [4,5], [4,5], [6,7], [6,7], [6,7], [8,10], [8,10], [8,10]],
            nguyetGiaiChi:   [8, 8, 9, 9, 10, 10, 11, 11, 6, 6, 7, 7],
            hoangAnChi:      [10, 1, 2, 5, 9, 3, 0, 6, 11, 4, 8, 7],
            minhTinhChi:     [8, 10, 0, 2, 4, 6, 8, 10, 0, 2, 4, 6],

            // --- Nhóm 2 Cát Tinh: Tốt cho cưới hỏi, hỷ sự ---
            tamHopChis: [
                [6,10], [11,7], [8,0], [9,1], [2,10], [11,3],
                [0,4],  [5,1],  [2,6], [3,7], [8,4],  [5,9]
            ],
            lucHopChi:       [11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
            mauThuongChis: [
                [11,0], [11,0], [11,0], [2,3], [2,3], [2,3],
                [4,1], [4,1], [4,1], [8,9], [8,9], [8,9]
            ],
            ichHauChi:       [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
            tucTheChi:       [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0],
            vuongNhatChi:    [2, 2, 2, 5, 5, 5, 8, 8, 8, 11, 11, 11],

            // --- Nhóm 3 Cát Tinh: Tốt cho xây dựng, động thổ ---
            nguPhuChi:       [11, 2, 5, 8, 11, 2, 5, 8, 11, 2, 5, 8],
            duongDucChi:     [7, 9, 11, 1, 3, 5, 7, 9, 11, 1, 3, 5],
            phucHauChi:      [2, 2, 2, 5, 5, 5, 8, 8, 8, 11, 11, 11],

            // --- Nhóm 4 Cát Tinh: Tốt cho cầu phúc, tế tự, giải oan ---
            thienXaPairs: [
                [4,2], [4,2], [4,2], [0,6], [0,6], [0,6],
                [4,8], [4,8], [4,8], [0,0], [0,0], [0,0]
            ],
            thienYChi:       [10, 11, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
            giaiThanChi:     [8, 8, 10, 10, 0, 0, 2, 2, 4, 4, 6, 6],
            thienGiaiChi:    [8, 8, 10, 10, 0, 0, 2, 2, 4, 4, 6, 6],
            thanhTamChi:     [11, 5, 0, 6, 1, 7, 2, 8, 3, 9, 4, 10],
            truThanChis:     [8, 9],
            yeuAnChi:        [2, 8, 3, 9, 4, 10, 5, 11, 6, 0, 7, 1],
            hoatDieuChi:     [5, 10, 7, 0, 9, 2, 11, 4, 1, 6, 3, 8],
            catKyChi:        [3, 3, 3, 6, 6, 6, 9, 9, 9, 0, 0, 0],

            // --- Nhóm 5 Cát Tinh: Tốt cho xuất hành, giao dịch, khai trương ---
            dichMaChi:       [8, 5, 2, 11, 8, 5, 2, 11, 8, 5, 2, 11],
            danNhatThoiDuc:  [6, 6, 6, 9, 9, 9, 0, 0, 0, 3, 3, 3],
            lucNghiChi:      [4, 3, 2, 1, 0, 11, 10, 9, 8, 7, 6, 5],
            duTuongChi:      [5, 11, 6, 0, 7, 1, 8, 2, 9, 3, 10, 4],

            // ================= HUNG SÁT NHẬT THẦN =================
            satChuDuongChi:  [5, 0, 7, 3, 8, 10, 1, 11, 6, 9, 2, 4],
            satChuAmChi:     [0, 1, 1, 10, 4, 4, 1, 4, 1, 4, 7, 4],
            thoTuRules: [
                [2, 10], [8, 4], [7, 11], [3, 5], [4, 0], [2, 6],
                [1, 1],  [9, 7], [0, 2],  [4, 8], [7, 3], [7, 9]
            ],
            vangVongChi:     [2, 5, 8, 11, 3, 6, 9, 0, 4, 7, 10, 1],
            bachHoChi:       [6, 8, 10, 0, 2, 4, 6, 8, 10, 0, 2, 4],
            huyenVuChi:      [9, 11, 5, 3, 1, 7, 9, 11, 5, 3, 1, 7],
            cauTranChi:      [11, 5, 3, 1, 7, 9, 11, 5, 3, 1, 7, 9],
            thienCuongChi:   [5, 0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10],
            haKhoiChi:       [11, 6, 1, 8, 3, 10, 5, 0, 7, 2, 9, 4],
            tuKhiChi:        [6, 7, 8, 9, 10, 11, 0, 1, 2, 3, 4, 5],
            quanPhuChi:      [6, 7, 8, 9, 10, 11, 0, 1, 2, 3, 4, 5],
            xichKhauChi:     [4, 1, 10, 7, 4, 1, 10, 7, 4, 1, 10, 7],
            tieuHongSaChi:   [5, 9, 1, 5, 9, 1, 5, 9, 1, 5, 9, 1],
            nguyetPhaChi:    [8, 9, 10, 11, 0, 1, 2, 3, 4, 5, 6, 7],

            // --- Nhóm 1 Hung Tinh: Xấu cho mọi việc ---
            hoangVuChis: [
                [5,9,1], [5,9,1], [5,9,1], [8,0,4], [8,0,4], [8,0,4],
                [11,3,7], [11,3,7], [11,3,7], [2,6,10], [2,6,10], [2,6,10]
            ],
            thienLaiChi:     [9, 6, 3, 0, 9, 6, 3, 0, 9, 6, 3, 0],
            bangTieuChi:     [5, 0, 1, 8, 3, 10, 11, 6, 7, 2, 9, 4],
            nguyetHinhChi:   [5, 0, 4, 8, 6, 1, 2, 9, 7, 11, 3, 10],
            toiChiChi:       [6, 0, 7, 1, 8, 2, 9, 3, 10, 4, 11, 5],

            // --- Cưới hỏi ---
            coThanChi:       [10, 11, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
            quaTuChi:        [4, 5, 6, 7, 8, 9, 10, 11, 0, 1, 2, 3],
            tuThoiCoQuaChi:  [1, 1, 1, 4, 4, 4, 7, 7, 7, 10, 10, 10],
            khongPhongChi:   [4, 5, 0, 10, 11, 7, 2, 3, 6, 8, 9, 1],
            nguyetYemChi:    [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 11],
            nhanCachChi:     [9, 7, 5, 3, 1, 11, 9, 7, 5, 3, 1, 11],
            lySangChi:       [9, 9, 9, 2, 2, 2, 10, 10, 10, 5, 5, 5],
            thanCachChi:     [5, 6, 7, 8, 9, 10, 11, 0, 1, 2, 3, 4],
            nguyetHuChi:     [1, 10, 7, 4, 1, 10, 7, 4, 1, 10, 7, 4],

            // --- Khai trương, Cầu tài ---
            tieuHaoChi:      [4, 5, 6, 7, 8, 9, 10, 11, 0, 1, 2, 3],
            daiHaoChi:       [5, 6, 7, 8, 9, 10, 11, 0, 1, 2, 3, 4],
            cuuKhongChi:     [4, 1, 10, 7, 4, 1, 10, 7, 4, 1, 10, 7],
            thienTacChi:     [4, 9, 2, 7, 0, 5, 10, 3, 8, 1, 6, 11],

            // --- Động thổ, Xây dựng ---
            thoPhuChi:       [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1],
            thoOnChi:        [4, 5, 6, 7, 8, 9, 10, 11, 0, 1, 2, 3],
            diaPhaChi:       [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0],
            loBanSatChi:     [0, 0, 0, 3, 3, 3, 6, 6, 6, 9, 9, 9],
            lucBatThanhChi:  [2, 6, 10, 5, 9, 1, 8, 0, 4, 11, 3, 7],
            hoaTaiChi:       [1, 7, 2, 8, 3, 9, 4, 10, 5, 11, 6, 0],
            nguyetHoaChi:    [5, 4, 3, 2, 1, 0, 11, 10, 9, 8, 7, 6],
            thienNgucHoaChi: [0, 3, 6, 9, 0, 3, 6, 9, 0, 3, 6, 9],
            daiSatChi:       [6, 3, 0, 9, 6, 3, 0, 9, 6, 3, 0, 9],
            phuDauSatChi:    [4, 4, 4, 7, 7, 7, 9, 9, 9, 0, 0, 0],
            nguyetKienCSChi: [3, 3, 3, 6, 6, 6, 9, 9, 9, 0, 0, 0],
            thienDiaChinhCS: [
                [9, 3], [9, 3], [9, 3], [2, 6], [2, 6], [2, 6],
                [3, 9], [3, 9], [3, 9], [6, 0], [6, 0], [6, 0]
            ],

            // --- Nhập trạch ---
            thienOnChi:      [11, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
            phiMaSatChi:     [0, 9, 6, 3, 0, 9, 6, 3, 0, 9, 6, 3],
            duongThacRules: [
                [0, 2], [1, 3], [0, 4], [3, 5], [2, 6], [3, 7],
                [6, 8], [7, 9], [6, 10], [9, 11], [8, 0], [9, 1]
            ],
            amThacRules: [
                [6, 10], [7, 9], [6, 8], [3, 7], [2, 6], [3, 5],
                [0, 4],  [1, 3], [0, 2], [9, 1], [8, 0], [9, 11]
            ],

            // --- Xuất hành ---
            nguQuyChi:       [6, 2, 4, 9, 3, 8, 1, 5, 10, 7, 11, 0],
            hoangSaChi:      [6, 2, 0, 6, 2, 0, 6, 2, 0, 6, 2, 0],
            kiepSatChi:      [11, 8, 5, 2, 11, 8, 5, 2, 11, 8, 5, 2],
            diaTacChi:       [1, 0, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2],
            loiCongChi:      [2, 11, 5, 8, 2, 11, 5, 8, 2, 11, 5, 8],

            // --- Mai táng ---
            trungTangCans:   [[0, 1], [0, 1], [5], [2, 3], [2, 3], [5], [6, 7], [6, 7], [5], [8, 9], [8, 9], [5]],
            trungPhucCans:   [[6, 7], [6, 7], [5], [8, 9], [8, 9], [4], [0, 1], [0, 1], [5], [2, 3], [2, 3], [5]],
            tamTangChi:      [4, 4, 4, 7, 7, 7, 10, 10, 10, 1, 1, 1],
            nguHuChi:        [5, 9, 1, 8, 0, 4, 11, 3, 7, 2, 6, 10],
            thoCamChi:       [11, 11, 11, 2, 2, 2, 5, 5, 5, 8, 8, 8],
            daoChiemChi:     [11, 2, 5, 8, 11, 2, 5, 8, 11, 2, 5, 8],
            quyKhocChi:      10
        };

        const TAM_NUONG_DAYS = [3, 7, 13, 18, 22, 27];
        const NGUYET_KY_DAYS = [5, 14, 23];
        const DUONG_CONG_KY = {
            1: [13], 2: [11], 3: [9], 4: [7], 5: [5], 6: [3],
            7: [1, 29], 8: [27], 9: [25], 10: [23], 11: [21], 12: [19]
        };

        function analyzeDayNgocHap(lunarDay, lunarMonth, dayCanIdx, dayChiIdx) {
            let mIdx = (lunarMonth - 1) % 12;
            let goodStars = [];
            let badStars = [];

            // ================= 1. CÁT TINH =================
            const tdRule = NGOC_HAP_RULES.thienDucRules[mIdx];
            if ((tdRule.type === 'can' && dayCanIdx === tdRule.val) || (tdRule.type === 'chi' && dayChiIdx === tdRule.val)) {
                goodStars.push("Thiên Đức");
            }
            const tdhRule = NGOC_HAP_RULES.thienDucHopRules[mIdx];
            if ((tdhRule.type === 'can' && dayCanIdx === tdhRule.val) || (tdhRule.type === 'chi' && dayChiIdx === tdhRule.val)) {
                goodStars.push("Thiên Đức Hợp");
            }
            if (dayCanIdx === NGOC_HAP_RULES.nguyetDucCan[mIdx]) goodStars.push("Nguyệt Đức");
            if (dayCanIdx === NGOC_HAP_RULES.nguyetDucHopCan[mIdx]) goodStars.push("Nguyệt Đức Hợp");
            if (dayChiIdx === NGOC_HAP_RULES.thienTaiChi[mIdx]) goodStars.push("Thiên Tài");
            if (dayChiIdx === NGOC_HAP_RULES.diaTaiChi[mIdx]) goodStars.push("Địa Tài");
            if (dayChiIdx === NGOC_HAP_RULES.nguyetTaiChi[mIdx]) goodStars.push("Nguyệt Tài");
            if (dayChiIdx === NGOC_HAP_RULES.locKhoChi[mIdx]) goodStars.push("Lộc Khố");
            if (dayChiIdx === NGOC_HAP_RULES.thienPhuChi[mIdx]) goodStars.push("Thiên Phú");
            if (dayChiIdx === NGOC_HAP_RULES.sinhKhiChi[mIdx]) goodStars.push("Sinh Khí");
            if (dayChiIdx === NGOC_HAP_RULES.thienThanhChi[mIdx]) goodStars.push("Thiên Thành");
            if (NGOC_HAP_RULES.thienPhucCan[mIdx] !== null && dayCanIdx === NGOC_HAP_RULES.thienPhucCan[mIdx]) {
                goodStars.push("Thiên Phúc");
            }
            if (dayChiIdx === NGOC_HAP_RULES.thienHyChi[mIdx]) goodStars.push("Thiên Hỷ");
            if (dayChiIdx === NGOC_HAP_RULES.thienMaChi[mIdx]) goodStars.push("Thiên Mã");
            if (dayChiIdx === NGOC_HAP_RULES.kinhTamChi[mIdx]) goodStars.push("Kính Tâm");
            if (dayChiIdx === NGOC_HAP_RULES.amDucChi[mIdx]) goodStars.push("Âm Đức");
            if (dayChiIdx === NGOC_HAP_RULES.phucSinhChi[mIdx]) goodStars.push("Phúc Sinh");

            // Nhóm 1 Cát Tinh mới bổ sung
            if ((NGOC_HAP_RULES.thienQuyCans[mIdx] || []).includes(dayCanIdx)) goodStars.push("Thiên Quý");
            if (dayChiIdx === NGOC_HAP_RULES.thienQuanChi[mIdx]) goodStars.push("Thiên Quan");
            if (dayCanIdx === NGOC_HAP_RULES.nguyetAnCan[mIdx]) goodStars.push("Nguyệt Ân");
            if (dayCanIdx === NGOC_HAP_RULES.nguyetKhongCan[mIdx]) goodStars.push("Nguyệt Không");
            if (dayChiIdx === NGOC_HAP_RULES.catKhanhChi[mIdx]) goodStars.push("Cát Khánh");
            if (dayChiIdx === NGOC_HAP_RULES.uViTinhChi[mIdx]) goodStars.push("U Vi Tinh");
            if (dayChiIdx === NGOC_HAP_RULES.manDucTinhChi[mIdx]) goodStars.push("Mãn Đức Tinh");
            if (dayChiIdx === NGOC_HAP_RULES.tueHopChi[mIdx]) goodStars.push("Tuế Hợp");
            if (dayChiIdx === NGOC_HAP_RULES.quanNhatChi[mIdx]) goodStars.push("Quan Nhật");
            if (dayChiIdx === NGOC_HAP_RULES.phoHoChi[mIdx]) goodStars.push("Phổ Hộ");
            if ((NGOC_HAP_RULES.daiHongSaChis[mIdx] || []).includes(dayChiIdx)) goodStars.push("Đại Hồng Sa");
            if (dayChiIdx === NGOC_HAP_RULES.nguyetGiaiChi[mIdx]) goodStars.push("Nguyệt Giải");
            if (dayChiIdx === NGOC_HAP_RULES.hoangAnChi[mIdx]) goodStars.push("Hoàng Ân");
            if (dayChiIdx === NGOC_HAP_RULES.minhTinhChi[mIdx]) goodStars.push("Minh Tinh");

            // Nhóm 2 Cát Tinh mới bổ sung (Cưới hỏi)
            if ((NGOC_HAP_RULES.tamHopChis[mIdx] || []).includes(dayChiIdx)) goodStars.push("Tam Hợp");
            if (dayChiIdx === NGOC_HAP_RULES.lucHopChi[mIdx]) goodStars.push("Lục Hợp");
            if ((NGOC_HAP_RULES.mauThuongChis[mIdx] || []).includes(dayChiIdx)) goodStars.push("Mẫu Thương");
            if (dayChiIdx === NGOC_HAP_RULES.ichHauChi[mIdx]) goodStars.push("Ích Hậu");
            if (dayChiIdx === NGOC_HAP_RULES.tucTheChi[mIdx]) goodStars.push("Tục Thế");
            if (dayChiIdx === NGOC_HAP_RULES.vuongNhatChi[mIdx]) goodStars.push("Vương Nhật");
            if (hasCanChiPair(BAT_TUONG_BY_MONTH[mIdx] || [], dayCanIdx, dayChiIdx)) goodStars.push("Bất Tương");

            // Nhóm 3 Cát Tinh mới bổ sung (Xây dựng, động thổ)
            if (dayChiIdx === NGOC_HAP_RULES.nguPhuChi[mIdx]) goodStars.push("Ngũ Phú");
            if (dayChiIdx === NGOC_HAP_RULES.duongDucChi[mIdx]) goodStars.push("Dương Đức");
            if (dayChiIdx === NGOC_HAP_RULES.phucHauChi[mIdx]) goodStars.push("Phúc Hậu");

            // Nhóm 4 Cát Tinh mới bổ sung (Cầu phúc, tế tự, giải oan)
            const txPair = NGOC_HAP_RULES.thienXaPairs[mIdx];
            if (dayCanIdx === txPair[0] && dayChiIdx === txPair[1]) goodStars.push("Thiên Xá");
            if (dayChiIdx === NGOC_HAP_RULES.thienYChi[mIdx]) goodStars.push("Thiên Y");
            if (dayChiIdx === NGOC_HAP_RULES.giaiThanChi[mIdx]) goodStars.push("Giải Thần");
            if (dayChiIdx === NGOC_HAP_RULES.thienGiaiChi[mIdx]) goodStars.push("Thiên Giải");
            if (dayChiIdx === NGOC_HAP_RULES.thanhTamChi[mIdx]) goodStars.push("Thánh Tâm");
            if (NGOC_HAP_RULES.truThanChis.includes(dayChiIdx)) goodStars.push("Trừ Thần");
            if (dayChiIdx === NGOC_HAP_RULES.yeuAnChi[mIdx]) goodStars.push("Yếu An");
            if (dayChiIdx === NGOC_HAP_RULES.hoatDieuChi[mIdx]) goodStars.push("Hoạt Diệu");
            if (dayChiIdx === NGOC_HAP_RULES.catKyChi[mIdx]) goodStars.push("Cát Kỳ");

            // Nhóm 5 Cát Tinh mới bổ sung (Xuất hành, giao dịch, khai trương)
            if (dayChiIdx === NGOC_HAP_RULES.dichMaChi[mIdx]) goodStars.push("Dịch Mã");
            if (dayChiIdx === NGOC_HAP_RULES.danNhatThoiDuc[mIdx]) {
                goodStars.push("Dân Nhật");
                goodStars.push("Thời Đức");
            }
            if (dayChiIdx === NGOC_HAP_RULES.lucNghiChi[mIdx]) goodStars.push("Lục Nghi");
            if (dayChiIdx === NGOC_HAP_RULES.duTuongChi[mIdx]) goodStars.push("Dữ Tương");

            // ================= 2. HUNG TINH CHUNG =================
            if (dayChiIdx === NGOC_HAP_RULES.satChuDuongChi[mIdx]) badStars.push("Sát Chủ Dương");
            if (dayChiIdx === NGOC_HAP_RULES.satChuAmChi[mIdx]) badStars.push("Sát Chủ Âm");
            const thoTuPair = NGOC_HAP_RULES.thoTuRules[mIdx];
            if (dayCanIdx === thoTuPair[0] && dayChiIdx === thoTuPair[1]) badStars.push("Thọ Tử");
            if (dayChiIdx === NGOC_HAP_RULES.vangVongChi[mIdx]) badStars.push("Vãng Vong");
            // Bạch Hổ gặp Thiên Giải sẽ hóa giải hung khí thành cát tinh
            if (dayChiIdx === NGOC_HAP_RULES.bachHoChi[mIdx] && !goodStars.includes("Thiên Giải")) {
                badStars.push("Bạch Hổ");
            }
            if (dayChiIdx === NGOC_HAP_RULES.huyenVuChi[mIdx]) badStars.push("Huyền Vũ");
            if (dayChiIdx === NGOC_HAP_RULES.cauTranChi[mIdx]) badStars.push("Câu Trận");
            if (dayChiIdx === NGOC_HAP_RULES.thienCuongChi[mIdx]) badStars.push("Thiên Cương");
            if (dayChiIdx === NGOC_HAP_RULES.haKhoiChi[mIdx]) badStars.push("Hà Khôi");
            if (dayChiIdx === NGOC_HAP_RULES.tuKhiChi[mIdx]) badStars.push("Tử Khí");
            if (dayChiIdx === NGOC_HAP_RULES.quanPhuChi[mIdx]) badStars.push("Quan Phù");
            if (dayChiIdx === NGOC_HAP_RULES.xichKhauChi[mIdx]) badStars.push("Xích Khẩu");
            if (dayChiIdx === NGOC_HAP_RULES.tieuHongSaChi[mIdx]) badStars.push("Tiểu Hồng Sa");
            if (dayChiIdx === NGOC_HAP_RULES.nguyetPhaChi[mIdx]) badStars.push("Nguyệt Phá");

            // Nhóm 1 Hung Tinh mới bổ sung
            if ((NGOC_HAP_RULES.hoangVuChis[mIdx] || []).includes(dayChiIdx)) badStars.push("Hoang Vu");
            if (dayChiIdx === NGOC_HAP_RULES.thienLaiChi[mIdx]) badStars.push("Thiên Lại");
            if (dayChiIdx === NGOC_HAP_RULES.bangTieuChi[mIdx]) badStars.push("Băng Tiêu Ngọa Hãm");
            if (dayChiIdx === NGOC_HAP_RULES.nguyetHinhChi[mIdx]) badStars.push("Nguyệt Hình");
            if (dayChiIdx === NGOC_HAP_RULES.toiChiChi[mIdx]) badStars.push("Tội Chỉ");

            let hdObj = getHoangDaoDay(lunarMonth, dayChiIdx);
            if (hdObj.name === "Chu Tước") badStars.push("Chu Tước Hắc Đạo");

            // Cưới hỏi
            if (dayChiIdx === NGOC_HAP_RULES.coThanChi[mIdx]) badStars.push("Cô Thần");
            if (dayChiIdx === NGOC_HAP_RULES.quaTuChi[mIdx]) badStars.push("Quả Tú");
            if (dayChiIdx === NGOC_HAP_RULES.tuThoiCoQuaChi[mIdx]) badStars.push("Tứ Thời Cô Quả");
            if (dayChiIdx === NGOC_HAP_RULES.khongPhongChi[mIdx]) badStars.push("Không Phòng");
            if (dayChiIdx === NGOC_HAP_RULES.nguyetYemChi[mIdx]) badStars.push("Nguyệt Yếm");
            if (dayChiIdx === NGOC_HAP_RULES.nhanCachChi[mIdx]) badStars.push("Nhân Cách");
            if (dayChiIdx === NGOC_HAP_RULES.lySangChi[mIdx]) badStars.push("Ly Sàng");
            if (dayChiIdx === NGOC_HAP_RULES.thanCachChi[mIdx]) badStars.push("Thần Cách");
            if (dayChiIdx === NGOC_HAP_RULES.nguyetHuChi[mIdx]) badStars.push("Nguyệt Hư");

            // Khai trương, Cầu tài
            if (dayChiIdx === NGOC_HAP_RULES.tieuHaoChi[mIdx]) badStars.push("Tiểu Hao");
            if (dayChiIdx === NGOC_HAP_RULES.daiHaoChi[mIdx]) badStars.push("Đại Hao");
            if (dayChiIdx === NGOC_HAP_RULES.cuuKhongChi[mIdx]) badStars.push("Cửu Không");
            if (dayChiIdx === NGOC_HAP_RULES.thienTacChi[mIdx]) badStars.push("Thiên Tặc");

            // Động thổ, Xây dựng
            if (dayChiIdx === NGOC_HAP_RULES.thoPhuChi[mIdx]) badStars.push("Thổ Phủ");
            if (dayChiIdx === NGOC_HAP_RULES.thoOnChi[mIdx]) badStars.push("Thổ Ôn");
            if (dayChiIdx === NGOC_HAP_RULES.diaPhaChi[mIdx]) badStars.push("Địa Phá");
            if (dayChiIdx === NGOC_HAP_RULES.loBanSatChi[mIdx]) badStars.push("Lỗ Ban Sát");
            if (dayChiIdx === NGOC_HAP_RULES.lucBatThanhChi[mIdx]) badStars.push("Lục Bất Thành");
            if (dayChiIdx === NGOC_HAP_RULES.hoaTaiChi[mIdx]) badStars.push("Hỏa Tai");
            if (dayChiIdx === NGOC_HAP_RULES.nguyetHoaChi[mIdx]) badStars.push("Nguyệt Hỏa");
            if (dayChiIdx === NGOC_HAP_RULES.thienNgucHoaChi[mIdx]) {
                badStars.push("Thiên Ngục");
                badStars.push("Thiên Hỏa");
            }
            if (dayChiIdx === NGOC_HAP_RULES.daiSatChi[mIdx]) badStars.push("Đại Sát");
            if (dayChiIdx === NGOC_HAP_RULES.phuDauSatChi[mIdx]) badStars.push("Phủ Đầu Sát");
            if (dayChiIdx === NGOC_HAP_RULES.nguyetKienCSChi[mIdx]) badStars.push("Nguyệt Kiến Chuyển Sát");
            const tdChinhPair = NGOC_HAP_RULES.thienDiaChinhCS[mIdx];
            if (dayCanIdx === tdChinhPair[0] && dayChiIdx === tdChinhPair[1]) badStars.push("Thiên Địa Chính Chuyển");

            // Nhập trạch
            if (dayChiIdx === NGOC_HAP_RULES.thienOnChi[mIdx]) badStars.push("Thiên Ôn");
            if (dayChiIdx === NGOC_HAP_RULES.phiMaSatChi[mIdx]) badStars.push("Phi Ma Sát");
            const dtPair = NGOC_HAP_RULES.duongThacRules[mIdx];
            if (dayCanIdx === dtPair[0] && dayChiIdx === dtPair[1]) badStars.push("Dương Thác");
            const atPair = NGOC_HAP_RULES.amThacRules[mIdx];
            if (dayCanIdx === atPair[0] && dayChiIdx === atPair[1]) badStars.push("Âm Thác");

            // Xuất hành
            if (dayChiIdx === NGOC_HAP_RULES.nguQuyChi[mIdx]) badStars.push("Ngũ Quỷ");
            if (dayChiIdx === NGOC_HAP_RULES.hoangSaChi[mIdx]) badStars.push("Hoàng Sa");
            if (dayChiIdx === NGOC_HAP_RULES.kiepSatChi[mIdx]) badStars.push("Kiếp Sát");
            if (dayChiIdx === NGOC_HAP_RULES.diaTacChi[mIdx]) badStars.push("Địa Tặc");
            if (dayChiIdx === NGOC_HAP_RULES.loiCongChi[mIdx]) badStars.push("Lôi Công");

            // Mai táng
            if ((NGOC_HAP_RULES.trungTangCans[mIdx] || []).includes(dayCanIdx)) badStars.push("Trùng Tang");
            if ((NGOC_HAP_RULES.trungPhucCans[mIdx] || []).includes(dayCanIdx)) badStars.push("Trùng Phục");
            if (dayChiIdx === NGOC_HAP_RULES.tamTangChi[mIdx]) badStars.push("Tam Tang");
            if (dayChiIdx === NGOC_HAP_RULES.nguHuChi[mIdx]) badStars.push("Ngũ Hư");
            if (dayChiIdx === NGOC_HAP_RULES.thoCamChi[mIdx]) badStars.push("Thổ Cẩm");
            if (dayChiIdx === NGOC_HAP_RULES.daoChiemChi[mIdx]) badStars.push("Đao Chiêm");
            if (dayChiIdx === NGOC_HAP_RULES.quyKhocChi) badStars.push("Quỷ Khốc");

            // Ngày kỵ cố định
            if (TAM_NUONG_DAYS.includes(lunarDay)) badStars.push("Tam Nương");
            if (NGUYET_KY_DAYS.includes(lunarDay)) badStars.push("Nguyệt Kỵ");
            if ((DUONG_CONG_KY[lunarMonth] || []).includes(lunarDay)) badStars.push("Dương Công Kỵ Nhật");

            // Bốn mùa chuyển sát (Thiên Địa Chuyển Sát - xét cả Can và Chi)
            if (lunarMonth <= 3 && (dayCanIdx === 1 || dayCanIdx === 7) && dayChiIdx === 3) {
                badStars.push("Thiên Địa Chuyển Sát");
            }
            if (lunarMonth >= 4 && lunarMonth <= 6 && (dayCanIdx === 2 || dayCanIdx === 4) && dayChiIdx === 6) {
                badStars.push("Thiên Địa Chuyển Sát");
            }
            if (lunarMonth >= 7 && lunarMonth <= 9 && (dayCanIdx === 7 || dayCanIdx === 9) && dayChiIdx === 9) {
                badStars.push("Thiên Địa Chuyển Sát");
            }
            if (lunarMonth >= 10 && (dayCanIdx === 8 || dayCanIdx === 2) && dayChiIdx === 0) {
                badStars.push("Thiên Địa Chuyển Sát");
            }

            // Tứ Thời Đại Mộ
            if (lunarMonth <= 3 && dayCanIdx === 1 && dayChiIdx === 7) badStars.push("Tứ Thời Đại Mộ");
            if (lunarMonth >= 4 && lunarMonth <= 6 && dayCanIdx === 2 && dayChiIdx === 10) badStars.push("Tứ Thời Đại Mộ");
            if (lunarMonth >= 7 && lunarMonth <= 9 && dayCanIdx === 7 && dayChiIdx === 1) badStars.push("Tứ Thời Đại Mộ");
            if (lunarMonth >= 10 && dayCanIdx === 8 && dayChiIdx === 4) badStars.push("Tứ Thời Đại Mộ");

            return { goodStars, badStars };
        }

        /**
         * ============================================================================
         * 4. CẤU HÌNH ĐẠI SỰ, QUY TẮC PHỦ QUYẾT (VETO RULE) & BẤM CUNG TRÙNG TANG
         * ============================================================================
         */
        const EVENT_CONFIG = {
            khai_truong: {
                title: "Khai Trương, Cầu Tài, Mở Cửa Hàng",
                goodTrucs: ["Trực Mãn", "Trực Thành", "Trực Khai", "Trực Định", "Trực Chấp"],
                badTrucs: ["Trực Phá", "Trực Nguy", "Trực Bế", "Trực Kiến"],
                priorityGoodStars: [
                    "Thiên Đức", "Nguyệt Đức", "Thiên Đức Hợp", "Nguyệt Đức Hợp",
                    "Thiên Tài", "Địa Tài", "Nguyệt Tài", "Lộc Khố", "Thiên Phú",
                    "Sinh Khí", "Thiên Thành", "Thiên Mã", "Dịch Mã", "Thời Đức",
                    "Dân Nhật", "Lục Nghi", "Dữ Tương", "Đại Hồng Sa"
                ]
            },
            cuoi_hoi: {
                title: "Cưới Hỏi (Giá Thú, Ăn Hỏi, Đón Dâu)",
                goodTrucs: ["Trực Định", "Trực Thành", "Trực Khai", "Trực Mãn", "Trực Bình"],
                badTrucs: ["Trực Phá", "Trực Nguy", "Trực Bế", "Trực Trừ"],
                priorityGoodStars: [
                    "Thiên Hỷ", "Thiên Đức", "Nguyệt Đức", "Thiên Đức Hợp", "Nguyệt Đức Hợp",
                    "Thiên Thành", "Âm Đức", "Phúc Sinh", "Tam Hợp", "Lục Hợp",
                    "Mẫu Thương", "Ích Hậu", "Tục Thế", "Vương Nhật", "Bất Tương", "Phổ Hộ"
                ]
            },
            dong_tho: {
                title: "Động Thổ, Xây Dựng, Sửa Chữa Nhà",
                goodTrucs: ["Trực Định", "Trực Thành", "Trực Khai", "Trực Mãn", "Trực Kiến"],
                badTrucs: ["Trực Phá", "Trực Nguy", "Trực Bế", "Trực Thu"],
                priorityGoodStars: [
                    "Thiên Đức", "Nguyệt Đức", "Sinh Khí", "Thiên Phú", "Thiên Thành",
                    "Thiên Phúc", "Phúc Sinh", "Ngũ Phú", "Dương Đức", "Địa Tài", "Lộc Khố"
                ]
            },
            nhap_trach: {
                title: "Nhập Trạch (Về Nhà Mới)",
                goodTrucs: ["Trực Thành", "Trực Khai", "Trực Mãn", "Trực Định", "Trực Bình"],
                badTrucs: ["Trực Phá", "Trực Nguy", "Trực Bế", "Trực Kiến"],
                priorityGoodStars: [
                    "Thiên Đức", "Nguyệt Đức", "Thiên Đức Hợp", "Nguyệt Đức Hợp",
                    "Thiên Thành", "Thiên Phú", "Sinh Khí", "Âm Đức", "Thiên Phúc", "Đại Hồng Sa"
                ]
            },
            xuat_hanh: {
                title: "Xuất Hành, Đi Xa, Ký Kết",
                goodTrucs: ["Trực Khai", "Trực Thành", "Trực Mãn", "Trực Định", "Trực Bình"],
                badTrucs: ["Trực Phá", "Trực Nguy", "Trực Bế", "Trực Thu"],
                priorityGoodStars: [
                    "Thiên Mã", "Dịch Mã", "Thiên Đức", "Nguyệt Đức", "Thiên Tài",
                    "Nguyệt Tài", "Sinh Khí", "Thiên Thành", "Thời Đức", "Dân Nhật", "Lục Nghi"
                ]
            },
            mai_tang: {
                title: "Mai Táng (Khâm Liệm, Di Quan, Hạ Huyệt)",
                goodTrucs: ["Trực Trừ", "Trực Nguy", "Trực Chấp", "Trực Bế", "Trực Thành"],
                badTrucs: ["Trực Kiến", "Trực Phá", "Trực Mãn", "Trực Khai"],
                priorityGoodStars: [
                    "Kính Tâm", "Âm Đức", "Phúc Sinh", "Thiên Đức", "Nguyệt Đức",
                    "Thiên Đức Hợp", "Nguyệt Đức Hợp", "Giải Thần", "Thiên Xá", "Thánh Tâm"
                ]
            }
        };

        const VETO_STARS_BY_EVENT = {
            general: [
                "Sát Chủ Dương", "Thọ Tử", "Tam Nương", "Nguyệt Kỵ", "Dương Công Kỵ Nhật",
                "Vãng Vong", "Thiên Địa Chuyển Sát", "Thiên Cương", "Hoang Vu",
                "Thiên Lại", "Thiên Ngục", "Băng Tiêu Ngọa Hãm", "Nguyệt Hình"
            ],
            khai_truong: [
                "Tiểu Hao", "Đại Hao", "Cửu Không", "Chu Tước Hắc Đạo",
                "Thiên Tặc", "Xích Khẩu", "Quan Phù", "Tử Khí"
            ],
            cuoi_hoi: [
                "Cô Thần", "Quả Tú", "Tứ Thời Cô Quả", "Không Phòng", "Nguyệt Yếm",
                "Nhân Cách", "Ly Sàng", "Thần Cách", "Nguyệt Hư", "Xích Khẩu",
                "Tiểu Hồng Sa", "Hà Khôi", "Bạch Hổ"
            ],
            dong_tho: [
                "Thổ Phủ", "Thổ Ôn", "Nguyệt Phá", "Địa Phá", "Lỗ Ban Sát",
                "Lục Bất Thành", "Hỏa Tai", "Nguyệt Hỏa", "Thiên Hỏa", "Đại Sát",
                "Phủ Đầu Sát", "Nguyệt Kiến Chuyển Sát", "Thiên Địa Chính Chuyển",
                "Lôi Công", "Hà Khôi", "Tử Khí", "Quan Phù", "Tiểu Hồng Sa", "Bạch Hổ"
            ],
            nhap_trach: [
                "Thiên Ôn", "Phi Ma Sát", "Dương Thác", "Âm Thác",
                "Chu Tước Hắc Đạo", "Thiên Tặc", "Hỏa Tai", "Nguyệt Hỏa", "Hà Khôi", "Bạch Hổ"
            ],
            xuat_hanh: [
                "Ngũ Quỷ", "Hoàng Sa", "Kiếp Sát", "Địa Tặc",
                "Chu Tước Hắc Đạo", "Lôi Công", "Xích Khẩu", "Bạch Hổ"
            ],
            mai_tang: [
                "Trùng Tang", "Trùng Phục", "Tam Tang", "Ngũ Hư", "Tứ Thời Đại Mộ",
                "Thổ Cẩm", "Đao Chiêm", "Quỷ Khốc", "Bạch Hổ", "Huyền Vũ", "Câu Trận", "Sát Chủ Âm"
            ]
        };

        // Kiểm tra xung khắc Địa Chi
        function isLucXung(chi1, chi2) {
            return Math.abs(chi1 - chi2) === 6;
        }

        function isTamHop(chi1, chi2) {
            let diff = Math.abs(chi1 - chi2);
            return diff === 4 || diff === 8;
        }

        const LUC_HOP_MAP = { 0: 1, 1: 0, 2: 11, 11: 2, 3: 10, 10: 3, 4: 9, 9: 4, 5: 8, 8: 5, 6: 7, 7: 6 };
        function isLucHop(chi1, chi2) {
            return LUC_HOP_MAP[chi1] === chi2;
        }

        const LUC_HAI_MAP = { 0: 7, 7: 0, 1: 6, 6: 1, 2: 5, 5: 2, 3: 4, 4: 3, 8: 11, 11: 8, 9: 10, 10: 9 };
        function isLucHai(chi1, chi2) {
            return LUC_HAI_MAP[chi1] === chi2;
        }

        function isTuongHinh(chi1, chi2) {
            if (chi1 === chi2 && [4, 6, 9, 11].includes(chi1)) return true;
            if ((chi1 === 0 && chi2 === 3) || (chi1 === 3 && chi2 === 0)) return true;
            const hinh1 = [2, 5, 8];
            if (hinh1.includes(chi1) && hinh1.includes(chi2) && chi1 !== chi2) return true;
            const hinh2 = [1, 10, 7];
            if (hinh2.includes(chi1) && hinh2.includes(chi2) && chi1 !== chi2) return true;
            return false;
        }

        function isCanKhac(can1, can2) {
            const pair = [can1, can2].sort((a, b) => a - b).join("-");
            return ["0-4", "1-5", "2-6", "3-7", "4-8", "5-9", "0-6", "1-7", "2-8", "3-9"].includes(pair);
        }

        /**
         * Bấm cung Trùng Tang / Nhập Mộ theo Thọ Mai Gia Lễ
         */
        function calculateTrungTangThoMai(age, gender, deathLunarMonth, deathLunarDay, deathHourChi) {
            let startIdx = (gender === "Nam") ? 2 : 8;
            let stepDir = (gender === "Nam") ? 1 : -1;

            let ageGroup = Math.floor(age / 10);
            let ageRem = age % 10;

            let pos = startIdx;
            if (ageGroup > 1) {
                pos = (pos + stepDir * (ageGroup - 1) + 120) % 12;
            }
            if (ageRem > 0) {
                pos = (pos + stepDir * ageRem + 120) % 12;
            }
            if (deathLunarMonth > 1) {
                pos = (pos + stepDir * (deathLunarMonth - 1) + 120) % 12;
            }
            if (deathLunarDay > 1) {
                pos = (pos + stepDir * (deathLunarDay - 1) + 120) % 12;
            }
            let hourSteps = (deathHourChi - 0 + 12) % 12;
            if (hourSteps > 0) {
                pos = (pos + stepDir * hourSteps + 120) % 12;
            }

            let cungName = DIA_CHI[pos];
            let statusType = "binh_an";
            let statusTitle = "Bình An / Thiên Di (Tốt)";
            let advice = "Cung bấm rơi vào cung lành, không phạm Trùng Tang hay Nhập Mộ. Gia đình an tâm lo liệu hậu sự theo nghi lễ thông thường.";

            if ([2, 8, 5, 11].includes(pos)) {
                statusType = "trung_tang";
                statusTitle = `Phạm TRÙNG TANG (Cung ${cungName} - Tứ Sinh)`;
                advice = "Theo Thọ Mai Gia Lễ, giờ mất rơi vào cung Tứ Sinh (Dần, Thân, Tỵ, Hợi) là phạm Trùng Tang. Cần hết sức thận trọng khi chọn ngày giờ Khâm liệm, Di quan và Hạ huyệt (tuyệt đối tránh ngày giờ Trùng Tang, Trùng Phục, Sát Chủ Âm) và nên mời sư thầy làm lễ trấn yểm, gửi linh lên chùa.";
            } else if ([4, 10, 1, 7].includes(pos)) {
                statusType = "nhap_mo";
                statusTitle = `Rơi vào NHẬP MỘ (Cung ${cungName} - Tứ Mộ)`;
                advice = "Rơi vào cung Tứ Mộ (Thìn, Tuất, Sửu, Mùi) là Nhập Mộ — người mất được yên nghỉ sâu dày, con cháu làm ăn phát đạt, bình an.";
            }

            return {
                cungName,
                statusType,
                statusTitle,
                advice
            };
        }

        /**
         * Hàm chấm điểm và lọc ngày tốt xấu cho một ngày Dương lịch cụ thể
         */
        function evaluateSingleDate(dd, mm, yy, eventKey, birthCanChi, birthNapAmElem) {
            let lunar = convertSolar2Lunar(dd, mm, yy, 7);
            let jd = lunar.jd;
            let dayCC = getDayCanChi(jd);
            let dayNapAm = getCanChiNapAmElement(dayCC.canIdx, dayCC.chiIdx);
            let truc = getTruc(lunar.month, dayCC.chiIdx);
            let hd = getHoangDaoDay(lunar.month, dayCC.chiIdx);
            let ntbTu = getNhiThapBatTu(jd);
            let stars = analyzeDayNgocHap(lunar.day, lunar.month, dayCC.canIdx, dayCC.chiIdx);

            let dateObj = new Date(yy, mm - 1, dd);
            let dow = THU_TRONG_TUAN[dateObj.getDay()];

            let cfg = EVENT_CONFIG[eventKey];
            let vetoList = [
                ...(eventKey === 'mai_tang' ? [] : VETO_STARS_BY_EVENT.general),
                ...(VETO_STARS_BY_EVENT[eventKey] || [])
            ];

            let vetoReasons = [];

            if (isLucXung(dayCC.chiIdx, birthCanChi.chiIdx)) {
                if (isCanKhac(dayCC.canIdx, birthCanChi.canIdx)) {
                    vetoReasons.push(`Thiên Khắc Địa Xung với tuổi ${birthCanChi.name}`);
                } else {
                    vetoReasons.push(`Ngày ${DIA_CHI[dayCC.chiIdx]} lục xung tuổi ${DIA_CHI[birthCanChi.chiIdx]}`);
                }
            }

            if (isTuongHinh(dayCC.chiIdx, birthCanChi.chiIdx)) {
                vetoReasons.push(`Ngày ${DIA_CHI[dayCC.chiIdx]} tương hình tuổi ${DIA_CHI[birthCanChi.chiIdx]}`);
            }

            for (let bStar of stars.badStars) {
                if (vetoList.includes(bStar)) {
                    vetoReasons.push(`Phạm sao xấu: ${bStar}`);
                }
            }

            if (cfg.badTrucs.includes(truc.name)) {
                vetoReasons.push(`Kỵ ${truc.name}`);
            }

            let napAmRel = evaluateNapAmRelation(birthNapAmElem, dayNapAm.element);
            if (napAmRel.status === "bad") {
                vetoReasons.push(napAmRel.label);
            }

            let score = 0;
            let highlights = [];

            if (hd.good) {
                score += 22;
                highlights.push(hd.label);
            } else {
                score += 4;
            }

            if (cfg.goodTrucs.includes(truc.name)) {
                score += 18;
                highlights.push(`${truc.name} (Tốt cho việc này)`);
            } else {
                score += 6;
            }

            if (ntbTu.good) {
                score += 8;
                highlights.push(`Sao ${ntbTu.name} (Cát tú)`);
            }

            score += napAmRel.score;
            if (napAmRel.status === "good") {
                highlights.push(napAmRel.label);
            }

            if (isTamHop(dayCC.chiIdx, birthCanChi.chiIdx)) {
                score += 24;
                highlights.push(`Tam Hợp tuổi ${DIA_CHI[birthCanChi.chiIdx]}`);
            } else if (isLucHop(dayCC.chiIdx, birthCanChi.chiIdx)) {
                score += 20;
                highlights.push(`Lục Hợp tuổi ${DIA_CHI[birthCanChi.chiIdx]}`);
            } else if (isLucHai(dayCC.chiIdx, birthCanChi.chiIdx)) {
                score -= 14;
            }

            let matchedPriorityStars = [];
            for (let gStar of stars.goodStars) {
                if (cfg.priorityGoodStars.includes(gStar)) {
                    score += 11;
                    matchedPriorityStars.push(gStar);
                } else {
                    score += 4;
                }
            }

            let otherBadCount = stars.badStars.filter(s => !vetoList.includes(s)).length;
            score -= otherBadCount * 5;

            let hdIndices = GIO_HD_BY_DAY_CHI[dayCC.chiIdx];
            let satChuHours = GIO_SAT_CHU_MAP[dayCC.chiIdx] || [];
            let goodHours = hdIndices.map(hIdx => {
                let hCanIdx = ((dayCC.canIdx % 5) * 2 + hIdx) % 10;
                let hChiIdx = hIdx;
                let hName = `${THIEN_CAN[hCanIdx]} ${DIA_CHI[hChiIdx]}`;
                let isClashBirth = isLucXung(hChiIdx, birthCanChi.chiIdx);
                let isSatChu = satChuHours.includes(hChiIdx);
                let hNapAm = getCanChiNapAmElement(hCanIdx, hChiIdx);
                let isNapAmBad = NGU_HANH_KHAC[hNapAm.element] === birthNapAmElem;
                return {
                    chiIdx: hIdx,
                    name: hName,
                    time: GIO_KHUNG[hIdx],
                    isClashBirth,
                    isSatChu,
                    isNapAmBad
                };
            }).filter(h => !h.isClashBirth && !h.isSatChu && !h.isNapAmBad);

            if (goodHours.length === 0) {
                goodHours = hdIndices.map(hIdx => {
                    let hCanIdx = ((dayCC.canIdx % 5) * 2 + hIdx) % 10;
                    return {
                        chiIdx: hIdx,
                        name: `${THIEN_CAN[hCanIdx]} ${DIA_CHI[hIdx]}`,
                        time: GIO_KHUNG[hIdx],
                        isClashBirth: isLucXung(hIdx, birthCanChi.chiIdx),
                        isSatChu: satChuHours.includes(hIdx)
                    };
                }).filter(h => !h.isClashBirth && !h.isSatChu);
            }

            const hasTopCuringStar = stars.goodStars.some(s =>
                ["Thiên Đức", "Nguyệt Đức", "Thiên Đức Hợp", "Nguyệt Đức Hợp", "Thiên Xá"].includes(s)
            );
            if (!hd.good && !hasTopCuringStar && vetoReasons.length === 0) {
                vetoReasons.push(`Ngày Hắc Đạo (${hd.name}) không có Đại Cát Tinh chế hóa`);
            }

            let isGoodDay = (vetoReasons.length === 0 && score >= 45);
            let ratingLabel = "Không Nên Dùng";
            if (isGoodDay) {
                if (hd.good && score >= 75) ratingLabel = "Đại Cát (Thượng Cát)";
                else if (hd.good && score >= 58) ratingLabel = "Cát (Rất Tốt)";
                else ratingLabel = "Thứ Cát (Tốt)";
            }

            return {
                solarStr: `${String(dd).padStart(2, '0')}/${String(mm).padStart(2, '0')}/${yy}`,
                dow,
                lunar,
                lunarStr: `${String(lunar.day).padStart(2, '0')}/${String(lunar.month).padStart(2, '0')}/${lunar.year}${lunar.leap ? ' (Nhuận)' : ''}`,
                dayCanChi: dayCC.name,
                dayNapAm: dayNapAm.full,
                truc: truc.name,
                hoangDao: hd.label,
                isHoangDao: hd.good,
                nhiThapBatTu: ntbTu,
                goodStars: stars.goodStars,
                matchedPriorityStars,
                badStars: stars.badStars,
                vetoReasons,
                highlights,
                score,
                isGoodDay,
                ratingLabel,
                goodHours
            };
        }

        /**
         * ============================================================================
         * 5. QUẢN LÝ GIAO DIỆN (UI), TẠO DỮ LIỆU FORM & XỬ LÝ SỰ KIỆN
         * ============================================================================
         */
        let lastGeneratedPlainText = "";

        function showToast(message) {
            const container = document.getElementById("toastContainer");
            const toast = document.createElement("div");
            toast.className = "bg-ink-900 text-paper-50 text-xs font-medium px-4 py-3 rounded-xl shadow-lg border border-gold-500/50 transition-opacity duration-300";
            toast.textContent = message;
            container.appendChild(toast);
            setTimeout(() => {
                toast.style.opacity = "0";
                setTimeout(() => toast.remove(), 300);
            }, 2800);
        }

        function getSelectedCalType(prefix) {
            const checked = document.querySelector(`input[name="${prefix}CalType"]:checked`);
            return checked ? checked.value : "solar";
        }

        function updateMonthOptions(prefix) {
            const calType = getSelectedCalType(prefix);
            const yearSel = document.getElementById(prefix + "Year");
            const monthSel = document.getElementById(prefix + "Month");
            const prevVal = monthSel.value || "1";
            const yearVal = parseInt(yearSel.value, 10) || 2000;

            monthSel.innerHTML = "";
            if (calType === "solar") {
                for (let m = 1; m <= 12; m++) {
                    let daysInM = getSolarMonthDays(m, yearVal);
                    monthSel.add(new Option(`Tháng ${m} (${daysInM} ngày)`, `${m}_0`));
                }
            } else {
                const leapM = getLeapMonthInLunarYear(yearVal);
                for (let m = 1; m <= 12; m++) {
                    let dNorm = getLunarMonthDays(m, yearVal, 0);
                    let tagNorm = dNorm === 30 ? "Đủ - 30 ngày" : "Thiếu - 29 ngày";
                    monthSel.add(new Option(`Tháng ${m} ÂL (${tagNorm})`, `${m}_0`));
                    if (leapM === m) {
                        let dLeap = getLunarMonthDays(m, yearVal, 1);
                        let tagLeap = dLeap === 30 ? "Đủ - 30 ngày" : "Thiếu - 29 ngày";
                        monthSel.add(new Option(`Tháng ${m} Nhuận ÂL (${tagLeap})`, `${m}_1`));
                    }
                }
            }

            if ([...monthSel.options].some(o => o.value === prevVal)) {
                monthSel.value = prevVal;
            } else if ([...monthSel.options].some(o => o.value === `${parseInt(prevVal, 10)}_0`)) {
                monthSel.value = `${parseInt(prevVal, 10)}_0`;
            }
        }

        function updateDayOptions(prefix) {
            const calType = getSelectedCalType(prefix);
            const yearVal = parseInt(document.getElementById(prefix + "Year").value, 10) || 2000;
            const monthRaw = document.getElementById(prefix + "Month").value || "1_0";
            const [mStr, leapStr] = monthRaw.split("_");
            const mVal = parseInt(mStr, 10) || 1;
            const leapVal = parseInt(leapStr, 10) || 0;

            const daySel = document.getElementById(prefix + "Day");
            const prevDay = parseInt(daySel.value, 10) || 1;

            let maxDays = 31;
            if (calType === "solar") {
                maxDays = getSolarMonthDays(mVal, yearVal);
            } else {
                maxDays = getLunarMonthDays(mVal, yearVal, leapVal) || 30;
            }

            daySel.innerHTML = "";
            for (let d = 1; d <= maxDays; d++) {
                daySel.add(new Option(`Ngày ${d}`, d));
            }
            daySel.value = Math.min(prevDay, maxDays);
        }

        function refreshCalendarInputs(prefix) {
            updateMonthOptions(prefix);
            updateDayOptions(prefix);
        }

        function updateTargetLunarMonths() {
            const targetYear = parseInt(document.getElementById("targetYear").value, 10) || 2026;
            const targetMonthSel = document.getElementById("targetLunarMonth");
            const prevVal = targetMonthSel.value || "all";

            const leapM = getLeapMonthInLunarYear(targetYear);
            targetMonthSel.innerHTML = "";
            targetMonthSel.add(new Option("Tất cả 12 tháng trong năm", "all"));

            for (let m = 1; m <= 12; m++) {
                let dNorm = getLunarMonthDays(m, targetYear, 0);
                let tagNorm = dNorm === 30 ? "Đủ 30 ngày" : "Thiếu 29 ngày";
                targetMonthSel.add(new Option(`Tháng ${m} Âm lịch (${tagNorm})`, `${m}_0`));

                if (leapM === m) {
                    let dLeap = getLunarMonthDays(m, targetYear, 1);
                    let tagLeap = dLeap === 30 ? "Đủ 30 ngày" : "Thiếu 29 ngày";
                    targetMonthSel.add(new Option(`Tháng ${m} Nhuận Âm lịch (${tagLeap})`, `${m}_1`));
                }
            }

            if ([...targetMonthSel.options].some(o => o.value === prevVal)) {
                targetMonthSel.value = prevVal;
            }
        }

        function populateSelects() {
            const currentYear = new Date().getFullYear();

            const birthYearSel = document.getElementById("birthYear");
            for (let y = currentYear; y >= 1920; y--) {
                birthYearSel.add(new Option(`Năm ${y}`, y));
            }
            birthYearSel.value = 1985;

            const deathYearSel = document.getElementById("deathYear");
            for (let y = currentYear + 5; y >= 2000; y--) {
                deathYearSel.add(new Option(`Năm ${y}`, y));
            }
            deathYearSel.value = currentYear;

            const targetYearSel = document.getElementById("targetYear");
            for (let y = currentYear - 1; y <= currentYear + 10; y++) {
                targetYearSel.add(new Option(`Năm ${y}`, y));
            }
            targetYearSel.value = currentYear;

            refreshCalendarInputs("birth");
            refreshCalendarInputs("death");
            updateTargetLunarMonths();
        }

        function toggleEventMode() {
            const ev = document.getElementById("eventType").value;
            const stdBox = document.getElementById("standardTargetBox");
            const mtBox = document.getElementById("maiTangTargetBox");

            if (ev === "mai_tang") {
                stdBox.classList.add("hidden");
                mtBox.classList.remove("hidden");
            } else {
                stdBox.classList.remove("hidden");
                mtBox.classList.add("hidden");
            }
        }

        function loadSample(type) {
            if (type === 1) {
                document.getElementById("fullName").value = "Trần Minh Quân";
                document.getElementById("gender").value = "Nam";
                document.querySelector('input[name="birthCalType"][value="solar"]').checked = true;
                document.getElementById("birthYear").value = 1985;
                refreshCalendarInputs("birth");
                document.getElementById("birthMonth").value = "8_0";
                updateDayOptions("birth");
                document.getElementById("birthDay").value = 15;

                document.getElementById("eventType").value = "khai_truong";
                toggleEventMode();
                document.getElementById("targetYear").value = 2026;
                updateTargetLunarMonths();
                document.getElementById("targetLunarMonth").value = "3_0";
                showToast("Đã nạp Mẫu 1: Nam sinh 15/08/1985 xem ngày Khai trương");
            } else if (type === 2) {
                document.getElementById("fullName").value = "Cụ Nguyễn Văn Thành";
                document.getElementById("gender").value = "Nam";
                document.querySelector('input[name="birthCalType"][value="lunar"]').checked = true;
                document.getElementById("birthYear").value = 1932;
                refreshCalendarInputs("birth");
                document.getElementById("birthMonth").value = "4_0";
                updateDayOptions("birth");
                document.getElementById("birthDay").value = 10;

                document.getElementById("eventType").value = "mai_tang";
                toggleEventMode();
                document.querySelector('input[name="deathCalType"][value="solar"]').checked = true;
                document.getElementById("deathYear").value = 2026;
                refreshCalendarInputs("death");
                document.getElementById("deathMonth").value = "5_0";
                updateDayOptions("death");
                document.getElementById("deathDay").value = 18;
                document.getElementById("deathHourChi").value = "5";
                showToast("Đã nạp Mẫu 2: Cụ sinh 1932, mất 18/05/2026 xem Mai táng & Trùng tang");
            }
            document.getElementById("trachCatForm").dispatchEvent(new Event("submit"));
        }

        function handleLookup(e) {
            e.preventDefault();

            const fullName = document.getElementById("fullName").value.trim() || "Gia Chủ";
            const gender = document.getElementById("gender").value;
            const birthCalType = getSelectedCalType("birth");
            const bDay = parseInt(document.getElementById("birthDay").value, 10);
            const [bMonthStr, bLeapStr] = (document.getElementById("birthMonth").value || "1_0").split("_");
            const bMonth = parseInt(bMonthStr, 10);
            const bLeap = parseInt(bLeapStr, 10) || 0;
            const bYear = parseInt(document.getElementById("birthYear").value, 10);

            let birthSolar, birthLunar;
            if (birthCalType === "solar") {
                birthSolar = [bDay, bMonth, bYear];
                birthLunar = convertSolar2Lunar(bDay, bMonth, bYear, 7);
            } else {
                birthLunar = { day: bDay, month: bMonth, year: bYear, leap: bLeap };
                birthSolar = convertLunar2Solar(bDay, bMonth, bYear, bLeap, 7);
                if (birthSolar[0] === 0) {
                    showToast("Ngày Âm lịch không tồn tại trong năm này, vui lòng kiểm tra lại!");
                    return;
                }
            }

            const birthCanChi = getYearCanChi(birthLunar.year);
            const birthNapAmElem = getCanChiNapAmElement(birthCanChi.canIdx, birthCanChi.chiIdx).element;
            const eventType = document.getElementById("eventType").value;

            if (eventType === "mai_tang") {
                renderMaiTangReport(fullName, gender, birthSolar, birthLunar, birthCanChi, birthNapAmElem);
            } else {
                renderStandardEventReport(fullName, gender, birthSolar, birthLunar, birthCanChi, birthNapAmElem, eventType);
            }

            const resSec = document.getElementById("resultSection");
            resSec.classList.remove("hidden");
            resSec.scrollIntoView({ behavior: "smooth", block: "start" });
        }

        /**
         * Hiển thị kết quả cho các Đại sự (Khai trương, Cưới hỏi, Động thổ, Nhập trạch, Xuất hành)
         */
        function renderStandardEventReport(fullName, gender, birthSolar, birthLunar, birthCanChi, birthNapAmElem, eventType) {
            const targetYear = parseInt(document.getElementById("targetYear").value, 10);
            const targetMonthRaw = document.getElementById("targetLunarMonth").value;
            const cfg = EVENT_CONFIG[eventType];
            const targetYearCC = getYearCanChi(targetYear);

            let candidateDays = [];
            let scanScopeLabel = "";

            if (targetMonthRaw === "all") {
                scanScopeLabel = `Tất cả 12 tháng Âm lịch năm ${targetYear} (${targetYearCC.name})`;
                let startJd = jdFromDate(1, 1, targetYear);
                let endJd = jdFromDate(31, 12, targetYear);
                for (let jd = startJd; jd <= endJd; jd++) {
                    let [d, m, y] = jdToDate(jd);
                    let l = convertSolar2Lunar(d, m, y, 7);
                    if (l.year === targetYear) {
                        candidateDays.push(evaluateSingleDate(d, m, y, eventType, birthCanChi, birthNapAmElem));
                    }
                }
            } else {
                const [tMonthStr, tLeapStr] = targetMonthRaw.split("_");
                const tMonth = parseInt(tMonthStr, 10);
                const tLeap = parseInt(tLeapStr, 10) || 0;
                const monthTotalDays = getLunarMonthDays(tMonth, targetYear, tLeap);
                const monthTypeLabel = monthTotalDays === 30 ? "tháng Đủ - 30 ngày" : "tháng Thiếu - 29 ngày";
                scanScopeLabel = `Tháng ${tMonth}${tLeap ? ' Nhuận' : ''} Âm lịch (${monthTypeLabel}) năm ${targetYear} (${targetYearCC.name})`;
                for (let ld = 1; ld <= monthTotalDays; ld++) {
                    let [sd, sm, sy] = convertLunar2Solar(ld, tMonth, targetYear, tLeap, 7);
                    if (sd > 0) {
                        candidateDays.push(evaluateSingleDate(sd, sm, sy, eventType, birthCanChi, birthNapAmElem));
                    }
                }
            }

            let goodDays = candidateDays.filter(d => d.isGoodDay);
            if (targetMonthRaw === "all") {
                goodDays.sort((a, b) => b.score - a.score);
            }

            let plainLines = [
                `PHIẾU TRA CỨU TRẠCH CÁT - NGỌC HẠP THÔNG THƯ (115 THẦN SÁT)`,
                `Gia chủ: ${fullName} (${gender})`,
                `Ngày sinh Dương lịch: ${String(birthSolar[0]).padStart(2,'0')}/${String(birthSolar[1]).padStart(2,'0')}/${birthSolar[2]}`,
                `Ngày sinh Âm lịch: ${String(birthLunar.day).padStart(2,'0')}/${String(birthLunar.month).padStart(2,'0')}/${birthLunar.year} - Tuổi ${birthCanChi.name} (${birthCanChi.napAm})`,
                `Đại sự: ${cfg.title}`,
                `Phạm vi tra cứu: ${scanScopeLabel}`,
                `------------------------------------------------------------`
            ];

            let html = `
                <!-- Profile & Summary Card -->
                <div class="bg-paper-50 rounded-2xl eastern-border overflow-hidden">
                    <div class="px-6 py-4 bg-cinnabar-700 text-paper-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                            <span class="text-xs uppercase tracking-wider text-gold-100 font-semibold">Hồ Sơ Bản Mệnh Gia Chủ</span>
                            <h3 class="font-serif text-xl font-bold mt-0.5">${fullName} (${gender})</h3>
                        </div>
                        <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-gold-500 text-ink-900">
                            Tuổi ${birthCanChi.name}
                        </span>
                    </div>

                    <div class="p-6 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div class="p-3.5 rounded-xl bg-white border border-paper-200 space-y-1.5">
                            <p><span class="text-ink-500">Ngày sinh Dương lịch:</span> <strong class="text-ink-900">${String(birthSolar[0]).padStart(2,'0')}/${String(birthSolar[1]).padStart(2,'0')}/${birthSolar[2]}</strong></p>
                            <p><span class="text-ink-500">Ngày sinh Âm lịch:</span> <strong class="text-ink-900">${String(birthLunar.day).padStart(2,'0')}/${String(birthLunar.month).padStart(2,'0')}/${birthLunar.year}${birthLunar.leap ? ' (Nhuận)' : ''}</strong></p>
                            <p><span class="text-ink-500">Ngũ hành Nạp Âm:</span> <strong class="text-cinnabar-700">${birthCanChi.napAm}</strong></p>
                        </div>
                        <div class="p-3.5 rounded-xl bg-white border border-paper-200 space-y-1.5">
                            <p><span class="text-ink-500">Đại sự tra cứu:</span> <strong class="text-ink-900">${cfg.title}</strong></p>
                            <p><span class="text-ink-500">Thời gian xét:</span> <strong class="text-ink-900">${scanScopeLabel}</strong></p>
                            <p><span class="text-ink-500">Kết quả lọc chuẩn:</span> <strong class="text-emerald-700">Tìm thấy ${goodDays.length} ngày Hoàng Đạo / Cát Nhật phù hợp</strong></p>
                        </div>
                    </div>
                </div>
            `;

            if (goodDays.length === 0) {
                plainLines.push("Không tìm thấy ngày Đại Cát hoàn hảo trong phạm vi đã chọn do phạm các hung tinh đại kỵ hoặc xung khắc tuổi.");
                html += `
                    <div class="bg-amber-50 border border-amber-300 rounded-2xl p-6 text-center space-y-2">
                        <h4 class="font-serif font-bold text-lg text-amber-900">Chưa Tìm Thấy Ngày Cát Lành Trọn Vẹn Trong Khoảng Thời Gian Này</h4>
                        <p class="text-sm text-amber-800 max-w-2xl mx-auto">
                            Các ngày trong tháng này đều vướng hung tinh đại kỵ với việc <strong>${cfg.title}</strong> (như Sát Chủ, Thọ Tử, Tam Nương, Nguyệt Kỵ, Thổ Phủ, Cô Thần...) hoặc xung khắc trực tiếp với tuổi <strong>${birthCanChi.name}</strong>. Quý gia chủ nên chọn sang tháng Âm lịch kế tiếp hoặc chọn chế độ <em>"Tất cả 12 tháng trong năm"</em>.
                        </p>
                    </div>
                `;
            } else {
                const displayDays = targetMonthRaw === "all" ? goodDays.slice(0, 18) : goodDays;
                html += `
                    <div class="space-y-4">
                        <div class="flex items-center justify-between">
                            <h3 class="font-serif text-lg font-bold text-ink-900 flex items-center gap-2">
                                <span class="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>
                                Danh Sách Ngày Tốt &amp; Giờ Hoàng Đạo Tuyển Chọn ${targetMonthRaw === "all" ? "(Top 18 ngày đẹp nhất năm)" : ""}
                            </h3>
                        </div>

                        <div class="grid grid-cols-1 gap-4">
                `;

                displayDays.forEach((d, idx) => {
                    plainLines.push(
                        `${idx + 1}. Dương lịch: ${d.solarStr} (${d.dow}) | Âm lịch: ${d.lunarStr} - Ngày ${d.dayCanChi}`,
                        `   - Đánh giá: ${d.ratingLabel} | ${d.truc} | ${d.hoangDao} | Nhị Thập Bát Tú: ${d.nhiThapBatTu.name}`,
                        `   - Cát tinh hội tụ: ${d.goodStars.join(", ") || "Không"}`,
                        `   - Giờ Hoàng Đạo hợp tuổi: ${d.goodHours.map(h => `${h.name} (${h.time})`).join("; ")}`,
                        ``
                    );

                    html += `
                        <div class="bg-white rounded-2xl eastern-border p-5 hover:border-gold-500 transition">
                            <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-paper-200">
                                <div class="flex items-start sm:items-center gap-3">
                                    <div class="w-10 h-10 rounded-xl bg-cinnabar-600 text-white font-serif font-bold flex items-center justify-center shrink-0">
                                        #${idx + 1}
                                    </div>
                                    <div>
                                        <div class="flex flex-wrap items-center gap-2">
                                            <span class="font-bold text-base sm:text-lg text-ink-900">Dương lịch: ${d.solarStr}</span>
                                            <span class="text-xs font-medium px-2 py-0.5 rounded bg-paper-100 text-ink-700">${d.dow}</span>
                                        </div>
                                        <p class="text-xs sm:text-sm text-cinnabar-700 font-semibold mt-0.5">
                                            Âm lịch: ${d.lunarStr} &bull; Ngày ${d.dayCanChi} (${d.dayNapAm})
                                        </p>
                                    </div>
                                </div>

                                <div class="flex flex-wrap items-center gap-2">
                                    <span class="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                        ${d.ratingLabel}
                                    </span>
                                    <span class="px-2.5 py-1 rounded-full text-xs font-semibold bg-gold-100 text-gold-600">
                                        ${d.hoangDao}
                                    </span>
                                    <span class="px-2.5 py-1 rounded-full text-xs font-semibold bg-paper-100 text-ink-700">
                                        ${d.truc}
                                    </span>
                                </div>
                            </div>

                            <!-- Details Grid -->
                            <div class="pt-3.5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                                <div class="space-y-2">
                                    <div>
                                        <span class="font-semibold text-ink-700">Điểm cát lành &amp; Hợp tuổi:</span>
                                        <div class="flex flex-wrap gap-1.5 mt-1">
                                            ${d.highlights.map(h => `<span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-xs font-medium border border-emerald-100">${h}</span>`).join("")}
                                        </div>
                                    </div>
                                    <div>
                                        <span class="font-semibold text-ink-700">Cát tinh Ngọc Hạp (115 Thần Sát):</span>
                                        <p class="text-ink-900 mt-0.5 leading-relaxed">
                                            ${d.goodStars.length > 0 ? d.goodStars.join(", ") : "Ngày bình hòa"}
                                        </p>
                                    </div>
                                    ${d.badStars.length > 0 ? `
                                    <div>
                                        <span class="font-semibold text-amber-800">Sao xấu nhỏ (Không kỵ việc này):</span>
                                        <span class="text-amber-700">${d.badStars.join(", ")}</span>
                                    </div>` : ""}
                                </div>

                                <div class="p-3 rounded-xl bg-paper-50 border border-paper-200 space-y-1.5">
                                    <span class="font-bold text-cinnabar-700 text-xs uppercase tracking-wide block">
                                        Khung Giờ Hoàng Đạo Tốt Nhất (Đã tránh giờ xung tuổi &amp; Sát Chủ):
                                    </span>
                                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                                        ${d.goodHours.map(h => `
                                            <div class="px-2.5 py-1.5 rounded-lg bg-white border border-paper-300 flex items-center justify-between text-xs">
                                                <span class="font-bold text-ink-900">Giờ ${h.name}</span>
                                                <span class="text-ink-500">${h.time}</span>
                                            </div>
                                        `).join("")}
                                    </div>
                                </div>
                            </div>
                        </div>
                    `;
                });

                html += `</div></div>`;
            }

            lastGeneratedPlainText = plainLines.join("\n");
            document.getElementById("resultContent").innerHTML = html;
        }

        /**
         * Hiển thị kết quả chuyên biệt cho việc Mai Táng & Bấm Cung Trùng Tang (Thọ Mai Gia Lễ)
         */
        function renderMaiTangReport(fullName, gender, birthSolar, birthLunar, birthCanChi, birthNapAmElem) {
            const deathCalType = getSelectedCalType("death");
            const dDay = parseInt(document.getElementById("deathDay").value, 10);
            const [dMonthStr, dLeapStr] = (document.getElementById("deathMonth").value || "1_0").split("_");
            const dMonth = parseInt(dMonthStr, 10);
            const dLeap = parseInt(dLeapStr, 10) || 0;
            const dYear = parseInt(document.getElementById("deathYear").value, 10);
            const deathHourChi = parseInt(document.getElementById("deathHourChi").value, 10);

            let deathSolar, deathLunar;
            if (deathCalType === "solar") {
                deathSolar = [dDay, dMonth, dYear];
                deathLunar = convertSolar2Lunar(dDay, dMonth, dYear, 7);
            } else {
                deathLunar = { day: dDay, month: dMonth, year: dYear, leap: dLeap };
                deathSolar = convertLunar2Solar(dDay, dMonth, dYear, dLeap, 7);
                if (deathSolar[0] === 0) {
                    showToast("Ngày mất Âm lịch không tồn tại trong năm này!");
                    return;
                }
            }

            let age = deathLunar.year - birthLunar.year + 1;
            if (age < 1) age = 1;

            let trungTangRes = calculateTrungTangThoMai(age, gender, deathLunar.month, deathLunar.day, deathHourChi);

            let startJd = deathLunar.jd;
            let funeralDays = [];
            for (let offset = 0; offset <= 7; offset++) {
                let jd = startJd + offset;
                let [sd, sm, sy] = jdToDate(jd);
                let evalObj = evaluateSingleDate(sd, sm, sy, "mai_tang", birthCanChi, birthNapAmElem);
                evalObj.offset = offset;
                funeralDays.push(evalObj);
            }

            let badgeClass = "bg-emerald-50 border-emerald-300 text-emerald-900";
            let badgeTag = "bg-emerald-600 text-white";
            if (trungTangRes.statusType === "trung_tang") {
                badgeClass = "bg-red-50 border-red-300 text-red-900";
                badgeTag = "bg-cinnabar-600 text-white";
            } else if (trungTangRes.statusType === "nhap_mo") {
                badgeClass = "bg-amber-50 border-amber-300 text-amber-900";
                badgeTag = "bg-gold-600 text-white";
            }

            let plainLines = [
                `PHIẾU TRA CỨU MAI TÁNG & BẤM CUNG TRÙNG TANG (THỌ MAI GIA LỄ)`,
                `Người quá cố: ${fullName} (${gender}) - Hưởng thọ/dương: ${age} tuổi`,
                `Sinh năm: ${birthCanChi.name} (${birthCanChi.napAm})`,
                `Thời điểm mất: ${String(deathSolar[0]).padStart(2,'0')}/${String(deathSolar[1]).padStart(2,'0')}/${deathSolar[2]} DL (${String(deathLunar.day).padStart(2,'0')}/${String(deathLunar.month).padStart(2,'0')}/${deathLunar.year} ÂL) - Giờ ${DIA_CHI[deathHourChi]}`,
                `Kết quả bấm cung Thọ Mai Gia Lễ: ${trungTangRes.statusTitle}`,
                `Lời khuyên: ${trungTangRes.advice}`,
                `------------------------------------------------------------`,
                `LỊCH NGÀY GIỜ KHÂM LIỆM, DI QUAN, HẠ HUYỆT (TRONG 7 NGÀY KẾ TIẾP):`
            ];

            let html = `
                <!-- Deceased Info & Trung Tang Result -->
                <div class="bg-paper-50 rounded-2xl eastern-border overflow-hidden">
                    <div class="px-6 py-4 bg-ink-900 text-paper-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                            <span class="text-xs uppercase tracking-wider text-gold-100 font-semibold">Hồ Sơ Tang Lễ &amp; Thọ Mai Gia Lễ</span>
                            <h3 class="font-serif text-xl font-bold mt-0.5">${fullName} (${gender}) — ${age} tuổi</h3>
                        </div>
                        <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-paper-200 text-ink-900">
                            Tuổi ${birthCanChi.name}
                        </span>
                    </div>

                    <div class="p-6 space-y-5">
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                            <div class="p-3.5 rounded-xl bg-white border border-paper-200 space-y-1">
                                <p><span class="text-ink-500">Ngày sinh:</span> <strong>${String(birthSolar[0]).padStart(2,'0')}/${String(birthSolar[1]).padStart(2,'0')}/${birthSolar[2]} DL</strong> (${String(birthLunar.day).padStart(2,'0')}/${String(birthLunar.month).padStart(2,'0')}/${birthLunar.year} ÂL)</p>
                                <p><span class="text-ink-500">Bản mệnh Nạp Âm:</span> <strong>${birthCanChi.napAm}</strong></p>
                            </div>
                            <div class="p-3.5 rounded-xl bg-white border border-paper-200 space-y-1">
                                <p><span class="text-ink-500">Thời điểm mất:</span> <strong>${String(deathSolar[0]).padStart(2,'0')}/${String(deathSolar[1]).padStart(2,'0')}/${deathSolar[2]} DL</strong> (${String(deathLunar.day).padStart(2,'0')}/${String(deathLunar.month).padStart(2,'0')}/${deathLunar.year} ÂL)</p>
                                <p><span class="text-ink-500">Giờ mất:</span> <strong>Giờ ${DIA_CHI[deathHourChi]} (${GIO_KHUNG[deathHourChi]})</strong></p>
                            </div>
                        </div>

                        <!-- Trung Tang Box -->
                        <div class="p-5 rounded-xl border ${badgeClass} space-y-2">
                            <div class="flex flex-wrap items-center justify-between gap-2">
                                <h4 class="font-serif font-bold text-base sm:text-lg">
                                    Kết Quả Bấm Cung Trùng Tang: ${trungTangRes.statusTitle}
                                </h4>
                                <span class="px-3 py-1 rounded-full text-xs font-bold ${badgeTag}">
                                    Cung ${trungTangRes.cungName}
                                </span>
                            </div>
                            <p class="text-sm leading-relaxed">${trungTangRes.advice}</p>
                        </div>
                    </div>
                </div>

                <!-- 7-day Funeral Schedule -->
                <div class="space-y-4">
                    <h3 class="font-serif text-lg font-bold text-ink-900 flex items-center gap-2">
                        <span class="w-2.5 h-2.5 rounded-full bg-cinnabar-600"></span>
                        Phân Tích Ngày Giờ Khâm Liệm, Di Quan &amp; Hạ Huyệt (7 Ngày Kế Tiếp)
                    </h3>

                    <div class="grid grid-cols-1 gap-4">
            `;

            funeralDays.forEach((d) => {
                let dayTag = d.offset === 0 ? "Ngày mất" : `+${d.offset} ngày`;
                let isSafeForBurial = d.vetoReasons.length === 0;

                plainLines.push(
                    `- ${d.solarStr} (${d.dow}) | ${d.lunarStr} ÂL (${d.dayCanChi}) [${dayTag}]: ${isSafeForBurial ? "DÙNG ĐƯỢC (" + d.ratingLabel + ")" : "CẦN TRÁNH (" + d.vetoReasons.join("; ") + ")"}`,
                    `  Giờ tốt trong ngày: ${d.goodHours.map(h => `${h.name} (${h.time})`).join(", ")}`
                );

                html += `
                    <div class="bg-white rounded-2xl eastern-border p-5 ${isSafeForBurial ? 'border-l-4 border-l-emerald-600' : 'border-l-4 border-l-red-500 bg-red-50/20'}">
                        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-paper-200">
                            <div>
                                <div class="flex flex-wrap items-center gap-2">
                                    <span class="px-2 py-0.5 rounded text-xs font-bold bg-ink-900 text-white">${dayTag}</span>
                                    <span class="font-bold text-base text-ink-900">${d.solarStr} (${d.dow})</span>
                                    <span class="text-xs sm:text-sm font-semibold text-cinnabar-700">&bull; ÂL: ${d.lunarStr} (Ngày ${d.dayCanChi})</span>
                                </div>
                                <p class="text-xs text-ink-500 mt-1">${d.truc} &bull; ${d.hoangDao} &bull; Sao ${d.nhiThapBatTu.name}</p>
                            </div>

                            <div>
                                ${isSafeForBurial
                                    ? `<span class="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">Có thể hành lễ (${d.ratingLabel})</span>`
                                    : `<span class="px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800 border border-red-200">Kỵ Hạ Huyệt / Di Quan</span>`
                                }
                            </div>
                        </div>

                        <div class="pt-3 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                            <div class="space-y-1.5">
                                ${isSafeForBurial ? `
                                    <p class="text-emerald-800 font-medium">Không phạm Trùng Tang, Trùng Phục, Sát Chủ Âm hay Tam Tang.</p>
                                    <p><span class="font-semibold text-ink-700">Cát tinh:</span> ${d.goodStars.join(", ") || "Ngày bình hòa"}</p>
                                ` : `
                                    <p class="font-bold text-red-700">Lý do kiêng kỵ:</p>
                                    <ul class="list-disc list-inside text-red-700 space-y-0.5">
                                        ${d.vetoReasons.map(r => `<li>${r}</li>`).join("")}
                                    </ul>
                                `}
                            </div>

                            <div class="p-3 rounded-xl bg-paper-50 border border-paper-200">
                                <span class="font-bold text-ink-800 text-xs uppercase block mb-1.5">Giờ Hoàng Đạo trong ngày (Tránh xung tuổi người mất):</span>
                                <div class="flex flex-wrap gap-1.5">
                                    ${d.goodHours.map(h => `
                                        <span class="px-2.5 py-1 rounded bg-white border border-paper-300 text-xs font-medium text-ink-900">
                                            ${h.name} (${h.time})
                                        </span>
                                    `).join("")}
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            });

            html += `</div></div>`;

            lastGeneratedPlainText = plainLines.join("\n");
            document.getElementById("resultContent").innerHTML = html;
        }

        function copyResultText() {
            if (!lastGeneratedPlainText) return;
            const textarea = document.createElement("textarea");
            textarea.value = lastGeneratedPlainText;
            textarea.style.position = "fixed";
            textarea.style.opacity = "0";
            document.body.appendChild(textarea);
            textarea.select();
            try {
                document.execCommand("copy");
                showToast("Đã sao chép toàn bộ phiếu kết quả vào bộ nhớ tạm!");
            } catch (err) {
                showToast("Không thể sao chép tự động, vui lòng bôi đen văn bản.");
            }
            document.body.removeChild(textarea);
        }

        window.onload = function () {
            populateSelects();
        };
