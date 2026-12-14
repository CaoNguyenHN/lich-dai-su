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
            let jdStart = jdFromDate(s1[0], s1[1], s1[2]);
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

        // Danh sách cố định Can-Chi cho U Vi Tinh, Mãn Đức Tinh, Thiên Xá & Bất Tương 12 tháng
        const U_VI_TINH_PAIRS = [
            [0,0], [1,1], [2,2], [0,10], [1,11], [2,0], [0,8], [1,9], [2,10],
            [6,6], [7,7], [8,8], [6,4], [7,5], [8,6], [6,2], [7,3], [8,4]
        ];

        const MAN_DUC_TINH_PAIRS = [
            [2,6], [3,7], [4,8], [2,4], [3,5], [4,6], [2,2], [3,3], [4,4],
            [8,0], [9,1], [0,2], [8,10], [9,11], [0,0], [8,8], [9,9], [0,10]
        ];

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

        function hasCanChiPair(list, canIdx, chiIdx) {
            return list.some(p => p[0] === canIdx && p[1] === chiIdx);
        }

        const NGOC_HAP_RULES = {
            // ================= CÁT TINH NHẬT THẦN =================
            thienDucRules: [
                { type: "can", val: 3 },  { type: "chi", val: 8 },  { type: "can", val: 8 },  { type: "can", val: 7 },
                { type: "chi", val: 11 }, { type: "can", val: 0 },  { type: "can", val: 9 },  { type: "chi", val: 2 },
                { type: "can", val: 2 },  { type: "can", val: 1 },  { type: "chi", val: 5 },  { type: "can", val: 6 }
            ],
            thienDucHopRules: [
                { type: "can", val: 8 },  { type: "chi", val: 5 },  { type: "can", val: 3 },  { type: "can", val: 2 },
                { type: "chi", val: 2 },  { type: "can", val: 5 },  { type: "can", val: 4 },  { type: "chi", val: 11 },
                { type: "can", val: 7 },  { type: "can", val: 6 },  { type: "chi", val: 8 },  { type: "can", val: 1 }
            ],
            nguyetDucCan:    [2, 0, 8, 6, 2, 0, 8, 6, 2, 0, 8, 6],
            nguyetDucHopCan: [7, 5, 3, 1, 7, 5, 3, 1, 7, 5, 3, 1],
            thienTaiChi:     [4, 6, 8, 10, 0, 2, 4, 6, 8, 10, 0, 2],
            diaTaiChi:       [5, 7, 9, 11, 1, 3, 5, 7, 9, 11, 1, 3],
            nguyetTaiChi:    [6, 5, 1, 7, 10, 11, 6, 5, 1, 7, 10, 11],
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

            // --- Bổ sung Nhóm 1 Cát Tinh: Tốt cho mọi việc ---
            thienQuyCans:    [[0,1], [0,1], [0,1], [2,3], [2,3], [2,3], [6,7], [6,7], [6,7], [8,9], [8,9], [8,9]],
            thienQuanChi:    [10, 11, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
            nguyetAnCan:     [2, 3, 6, 5, 4, 7, 8, 9, 6, 1, 0, 7],
            nguyetKhongCan:  [8, 6, 2, 0, 8, 6, 2, 0, 8, 6, 2, 0],
            catKhanhChi:     [9, 2, 11, 4, 1, 6, 3, 8, 5, 10, 7, 0],
            quanNhatChi:     [6, 7, 8, 9, 10, 11, 0, 1, 2, 3, 4, 5],
            phoHoChi:        [8, 7, 6, 5, 4, 3, 2, 1, 0, 11, 10, 9],
            daiHongSaChis:   [[0,1], [0,1], [0,1], [4,5], [4,5], [4,5], [6,7], [6,7], [6,7], [8,9], [8,9], [8,9]],

            // --- Bổ sung Nhóm 2 Cát Tinh: Tốt cho cưới hỏi, hỷ sự ---
            tamHopChis: [
                [6,10], [11,7], [8,0], [9,1], [2,10], [11,3],
                [0,4],  [5,1],  [2,6], [3,7], [8,4],  [5,9]
            ],
            lucHopChi:       [11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
            mauThuongChis: [
                [11,0], [11,0], [11,0], [2,3], [2,3], [2,3],
                [4,10,1,7], [4,10,1,7], [4,10,1,7], [8,9], [8,9], [8,9]
            ],
            ichHauChi:       [5, 6, 7, 8, 9, 10, 11, 0, 1, 2, 3, 4],
            tucTheChi:       [6, 7, 8, 9, 10, 11, 0, 1, 2, 3, 4, 5],
            vuongNhatChi:    [2, 2, 2, 5, 5, 5, 8, 8, 8, 11, 11, 11],

            // --- Bổ sung Nhóm 3 Cát Tinh: Tốt cho xây dựng, động thổ ---
            nguPhuChi:       [11, 2, 5, 8, 11, 2, 5, 8, 11, 2, 5, 8],
            duongDucChi:     [7, 9, 11, 1, 3, 5, 7, 9, 11, 1, 3, 5],

            // --- Bổ sung Nhóm 4 Cát Tinh: Tốt cho cầu phúc, tế tự, giải oan ---
            thienXaPairs: [
                [4,2], [4,2], [4,2], [0,6], [0,6], [0,6],
                [4,8], [4,8], [4,8], [0,0], [0,0], [0,0]
            ],
            thienYChi:       [10, 11, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
            giaiThanChi:     [8, 8, 10, 10, 0, 0, 2, 2, 4, 4, 6, 6],
            thanhTamChi:     [11, 5, 0, 6, 1, 7, 2, 8, 3, 9, 4, 10],
            truThanChis:     [8, 9],
            yeuAnChi:        [2, 8, 3, 9, 4, 10, 5, 11, 6, 0, 7, 1],
            hoatDieuChi:     [5, 10, 3, 8, 1, 6, 11, 4, 9, 2, 7, 0],
            catKyChi:        [3, 3, 3, 6, 6, 6, 9, 9, 9, 0, 0, 0],

            // --- Bổ sung Nhóm 5 Cát Tinh: Tốt cho xuất hành, giao dịch, khai trương ---
            dichMaChi:       [8, 5, 2, 11, 8, 5, 2, 11, 8, 5, 2, 11],
            thoiDucChi:      [6, 6, 6, 4, 4, 4, 0, 0, 0, 2, 2, 2],
            lucNghiChi:      [4, 3, 2, 1, 0, 11, 10, 9, 8, 7, 6, 5],
            duTuongChi:      [5, 11, 6, 0, 7, 1, 8, 2, 9, 3, 10, 4],
            danNhatChi:      [6, 6, 6, 9, 9, 9, 0, 0, 0, 3, 3, 3],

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

            // --- Bổ sung Nhóm 1 Hung Tinh: Xấu cho mọi việc ---
            hoangVuChis: [
                [5,9,1], [5,9,1], [5,9,1], [8,0,4], [8,0,4], [8,0,4],
                [11,3,7], [11,3,7], [11,3,7], [2,6,10], [2,6,10], [2,6,10]
            ],
            thienLaiChi:     [9, 6, 3, 0, 9, 6, 3, 0, 9, 6, 3, 0],
            bangTieuChi:     [5, 0, 1, 8, 3, 10, 11, 6, 7, 2, 9, 4],
            nguyetHinhChi:   [5, 0, 4, 8, 6, 1, 2, 9, 7, 11, 3, 10],

            // --- Cưới hỏi ---
            coThanChi:       [10, 11, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
            quaTuChi:        [4, 5, 6, 7, 8, 9, 10, 11, 0, 1, 2, 3],
            tuThoiCoQuaChi:  [1, 1, 1, 4, 4, 4, 7, 7, 7, 10, 10, 10],
            khongPhongChi:   [4, 5, 0, 10, 11, 7, 2, 3, 6, 8, 9, 1],
            nguyetYemChi:    [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 11],
            nhanCachChi:     [9, 7, 5, 3, 1, 11, 9, 7, 5, 3, 1, 11],
            lySangChi:       [9, 9, 9, 2, 2, 2, 10, 10, 10, 5, 5, 5],
            // Bổ sung Nhóm 3 Hung Tinh: Kỵ cưới hỏi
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
            // Bổ sung Nhóm 2 Hung Tinh: Kỵ xây dựng, động thổ
            lucBatThanhChi:  [2, 6, 10, 5, 9, 1, 8, 0, 4, 11, 3, 7],
            hoaTaiChi:       [1, 7, 3, 9, 1, 7, 3, 9, 1, 7, 3, 9],
            nguyetHoaChi:    [5, 4, 3, 2, 1, 0, 11, 10, 9, 8, 7, 6],
            thienHoaChi:     [0, 3, 6, 9, 0, 3, 6, 9, 0, 3, 6, 9],
            daiSatChi:       [6, 3, 0, 9, 6, 3, 0, 9, 6, 3, 0, 9],
            phuDauSatChi:    [4, 4, 4, 7, 7, 7, 10, 10, 10, 1, 1, 1],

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
            // Bổ sung Nhóm 4 Hung Tinh: Kỵ xuất hành
            loiCongChi:      [2, 11, 5, 8, 2, 11, 5, 8, 2, 11, 5, 8],

            // --- Mai táng ---
            trungTangCans:   [[0, 1], [0, 1], [5], [2, 3], [2, 3], [5], [6, 7], [6, 7], [5], [8, 9], [8, 9], [5]],
            trungPhucCans:   [[6, 7], [6, 7], [5], [8, 9], [8, 9], [4], [0, 1], [0, 1], [5], [2, 3], [2, 3], [5]],
            tamTangChi:      [4, 4, 4, 7, 7, 7, 10, 10, 10, 1, 1, 1],
            nguHuChi:        [5, 9, 1, 8, 0, 4, 11, 3, 7, 2, 6, 10],
            thoCamChi:       [11, 11, 11, 2, 2, 2, 5, 5, 5, 8, 8, 8],
            // Bổ sung Nhóm 5 Hung Tinh: Kỵ an táng, cải táng
            daoChiemChi:     [11, 2, 5, 8, 11, 2, 5, 8, 11, 2, 5, 8]
        };

        const TAM_NUONG_DAYS = [3, 7, 13, 18, 22, 27];
        const NGUYET_KY_DAYS = [5, 14, 23];
        const DUONG_CONG_KY = {
            1: [13], 2: [11], 3: [9], 4: [7], 5: [5], 6: [3],
            7: [1, 29], 8: [27], 9: [25], 10: [23], 11: [21], 12: [19]
        };

        // Phân tích toàn bộ 115 Thần Sát (Cát tinh & Hung tinh) của một ngày
        function analyzeDayNgocHap(lunarDay, lunarMonth, dayCanIdx, dayChiIdx, yearCanIdx, yearChiIdx) {
            let mIdx = lunarMonth - 1;
            let goodStars = [];
            let badStars = [];

            // ================= 1. CÁT TINH =================
            const tdRule = NGOC_HAP_RULES.thienDucRules[mIdx];
            if ((tdRule.type === "can" && dayCanIdx === tdRule.val) || (tdRule.type === "chi" && dayChiIdx === tdRule.val)) {
                goodStars.push("Thiên Đức");
            }
            const tdhRule = NGOC_HAP_RULES.thienDucHopRules[mIdx];
            if ((tdhRule.type === "can" && dayCanIdx === tdhRule.val) || (tdhRule.type === "chi" && dayChiIdx === tdhRule.val)) {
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
            if (hasCanChiPair(U_VI_TINH_PAIRS, dayCanIdx, dayChiIdx)) goodStars.push("U Vi Tinh");
            if (hasCanChiPair(MAN_DUC_TINH_PAIRS, dayCanIdx, dayChiIdx)) goodStars.push("Mãn Đức Tinh");
            if (isCanHop(dayCanIdx, yearCanIdx) && isLucHop(dayChiIdx, yearChiIdx)) goodStars.push("Tuế Hợp");
            if (dayChiIdx === NGOC_HAP_RULES.quanNhatChi[mIdx]) goodStars.push("Quan Nhật");
            if (dayChiIdx === NGOC_HAP_RULES.phoHoChi[mIdx]) goodStars.push("Phổ Hộ");
            if ((NGOC_HAP_RULES.daiHongSaChis[mIdx] || []).includes(dayChiIdx)) goodStars.push("Đại Hồng Sa");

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

            // Nhóm 4 Cát Tinh mới bổ sung (Cầu phúc, tế tự, giải oan)
            const txPair = NGOC_HAP_RULES.thienXaPairs[mIdx];
            if (dayCanIdx === txPair[0] && dayChiIdx === txPair[1]) goodStars.push("Thiên Xá");
            if (dayChiIdx === NGOC_HAP_RULES.thienYChi[mIdx]) goodStars.push("Thiên Y");
            if (dayChiIdx === NGOC_HAP_RULES.giaiThanChi[mIdx]) goodStars.push("Giải Thần");
            if (dayChiIdx === NGOC_HAP_RULES.thanhTamChi[mIdx]) goodStars.push("Thánh Tâm");
            if (NGOC_HAP_RULES.truThanChis.includes(dayChiIdx)) goodStars.push("Trừ Thần");
            if (dayChiIdx === NGOC_HAP_RULES.yeuAnChi[mIdx]) goodStars.push("Yếu An");
            if (dayChiIdx === NGOC_HAP_RULES.hoatDieuChi[mIdx]) goodStars.push("Hoạt Diệu");
            if (dayChiIdx === NGOC_HAP_RULES.catKyChi[mIdx]) goodStars.push("Cát Kỳ");

            // Nhóm 5 Cát Tinh mới bổ sung (Xuất hành, giao dịch, khai trương)
            if (dayChiIdx === NGOC_HAP_RULES.dichMaChi[mIdx]) goodStars.push("Dịch Mã");
            if (dayChiIdx === NGOC_HAP_RULES.thoiDucChi[mIdx]) goodStars.push("Thời Đức");
            if (dayChiIdx === NGOC_HAP_RULES.lucNghiChi[mIdx]) goodStars.push("Lục Nghi");
            if (dayChiIdx === NGOC_HAP_RULES.duTuongChi[mIdx]) goodStars.push("Dữ Tương");
            if (dayChiIdx === NGOC_HAP_RULES.danNhatChi[mIdx]) goodStars.push("Dân Nhật");

            // ================= 2. HUNG TINH CHUNG =================
            if (dayChiIdx === NGOC_HAP_RULES.satChuDuongChi[mIdx]) badStars.push("Sát Chủ Dương");
            if (dayChiIdx === NGOC_HAP_RULES.satChuAmChi[mIdx]) badStars.push("Sát Chủ Âm");
            const thoTuPair = NGOC_HAP_RULES.thoTuRules[mIdx];
            if (dayCanIdx === thoTuPair[0] && dayChiIdx === thoTuPair[1]) badStars.push("Thọ Tử");
            if (dayChiIdx === NGOC_HAP_RULES.vangVongChi[mIdx]) badStars.push("Vãng Vong");
            if (dayChiIdx === NGOC_HAP_RULES.bachHoChi[mIdx]) badStars.push("Bạch Hổ");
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

            let hdObj = getHoangDaoDay(lunarMonth, dayChiIdx);
            if (!hdObj.good && hdObj.name === "Chu Tước") badStars.push("Chu Tước Hắc Đạo");

            // ================= 3. HUNG TINH CHUYÊN BIỆT =================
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
            if (dayChiIdx === NGOC_HAP_RULES.thienHoaChi[mIdx]) badStars.push("Thiên Hỏa");
            if (dayChiIdx === NGOC_HAP_RULES.daiSatChi[mIdx]) badStars.push("Đại Sát");
            if (dayChiIdx === NGOC_HAP_RULES.phuDauSatChi[mIdx]) badStars.push("Phủ Đầu Sát");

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

            // Ngày kỵ cố định
            if (TAM_NUONG_DAYS.includes(lunarDay)) badStars.push("Tam Nương");
            if (NGUYET_KY_DAYS.includes(lunarDay)) badStars.push("Nguyệt Kỵ");
            if ((DUONG_CONG_KY[lunarMonth] || []).includes(lunarDay)) badStars.push("Dương Công Kỵ Nhật");

            // Thiên Địa Chuyển Sát (Chuẩn cặp Can - Chi theo 4 mùa)
            if ([1, 2, 3].includes(lunarMonth) && dayChiIdx === 3 && [1, 7].includes(dayCanIdx)) badStars.push("Thiên Địa Chuyển Sát");
            if ([4, 5, 6].includes(lunarMonth) && dayChiIdx === 6 && [2, 4].includes(dayCanIdx)) badStars.push("Thiên Địa Chuyển Sát");
            if ([7, 8, 9].includes(lunarMonth) && dayChiIdx === 9 && [7, 9].includes(dayCanIdx)) badStars.push("Thiên Địa Chuyển Sát");
            if ([10, 11, 12].includes(lunarMonth) && dayChiIdx === 0 && [8, 2].includes(dayCanIdx)) badStars.push("Thiên Địa Chuyển Sát");

            // Tứ Thời Đại Mộ (Chuẩn cặp Can - Chi duy nhất mỗi mùa)
            if ([1, 2, 3].includes(lunarMonth) && dayCanIdx === 1 && dayChiIdx === 7) badStars.push("Tứ Thời Đại Mộ");
            if ([4, 5, 6].includes(lunarMonth) && dayCanIdx === 2 && dayChiIdx === 10) badStars.push("Tứ Thời Đại Mộ");
            if ([7, 8, 9].includes(lunarMonth) && dayCanIdx === 7 && dayChiIdx === 1) badStars.push("Tứ Thời Đại Mộ");
            if ([10, 11, 12].includes(lunarMonth) && dayCanIdx === 8 && dayChiIdx === 4) badStars.push("Tứ Thời Đại Mộ");

            return {
                goodStars: [...new Set(goodStars)],
                badStars: [...new Set(badStars)]
            };
        }

        function getMonthCanChi(lunarMonth, lunarYear) {
            let yearCanIdx = (lunarYear + 6) % 10;
            let startCan = ((yearCanIdx % 5) * 2 + 2) % 10;
            let canIdx = (startCan + lunarMonth - 1) % 10;
            let chiIdx = (lunarMonth + 1) % 12;
            return {
                canIdx,
                chiIdx,
                name: `${THIEN_CAN[canIdx]} ${DIA_CHI[chiIdx]}`
            };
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

        const TRUC_NAMES = ["Kiến", "Trừ", "Mãn", "Bình", "Định", "Chấp", "Phá", "Nguy", "Thành", "Thu", "Khai", "Bế"];
        function getTruc(lunarMonth, dayChiIdx) {
            let monthChiIdx = (lunarMonth + 1) % 12;
            let trucIdx = (dayChiIdx - monthChiIdx + 12) % 12;
            return TRUC_NAMES[trucIdx];
        }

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

        function getHoangDaoDay(lunarMonth, dayChiIdx) {
            let startChi = (((lunarMonth - 1) % 6) * 2) % 12;
            let offset = (dayChiIdx - startChi + 12) % 12;
            return HOANG_DAO_STARS[offset];
        }

        const GIO_HOANG_DAO_MAP = {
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

        function getHourCanName(dayCanIdx, hourChiIdx) {
            let startCan = (dayCanIdx % 5) * 2;
            let hourCan = (startCan + hourChiIdx) % 10;
            return `${THIEN_CAN[hourCan]} ${DIA_CHI[hourChiIdx]}`;
        }

        /**
         * ============================================================================
         * 4. QUAN HỆ ĐỊA CHI (XUNG, HẠI, HÌNH, TAM HỢP, LỤC HỢP) & HẠN TUỔI
         * ============================================================================
         */
        function isLucXung(chi1, chi2) {
            return (chi1 + 6) % 12 === chi2;
        }

        const LUC_HAI_PAIRS = { 0: 7, 7: 0, 1: 6, 6: 1, 2: 5, 5: 2, 3: 4, 4: 3, 8: 11, 11: 8, 9: 10, 10: 9 };
        function isLucHai(chi1, chi2) {
            return LUC_HAI_PAIRS[chi1] === chi2;
        }

        const LUC_HOP_PAIRS = { 0: 1, 1: 0, 2: 11, 11: 2, 3: 10, 10: 3, 4: 9, 9: 4, 5: 8, 8: 5, 6: 7, 7: 6 };
        function isLucHop(chi1, chi2) {
            return LUC_HOP_PAIRS[chi1] === chi2;
        }

        function isTamHop(chi1, chi2) {
            return chi1 !== chi2 && ((chi1 - chi2 + 12) % 4 === 0);
        }

        function isCanKhac(can1, can2) {
            let g1 = Math.floor(can1 / 2);
            let g2 = Math.floor(can2 / 2);
            return ((g1 + 2) % 5 === g2) || ((g2 + 2) % 5 === g1);
        }

        function isCanHop(can1, can2) {
            return (can1 + 5) % 10 === can2;
        }

        function checkDiaChiHinh(chi1, chi2) {
            if (chi1 === chi2 && [4, 6, 9, 11].includes(chi1)) {
                return `Tự Hình (${DIA_CHI[chi1]} - ${DIA_CHI[chi2]})`;
            }
            if ((chi1 === 0 && chi2 === 3) || (chi1 === 3 && chi2 === 0)) {
                return "Tương Hình Vô Lễ (Tý - Mão)";
            }
            const voAn = [2, 5, 8];
            if (chi1 !== chi2 && voAn.includes(chi1) && voAn.includes(chi2)) {
                return `Tam Hình Vô Ân (${DIA_CHI[chi1]} - ${DIA_CHI[chi2]})`;
            }
            const triThe = [1, 7, 10];
            if (chi1 !== chi2 && triThe.includes(chi1) && triThe.includes(chi2)) {
                return `Tam Hình Trì Thế (${DIA_CHI[chi1]} - ${DIA_CHI[chi2]})`;
            }
            return null;
        }

        function checkTamTai(birthChi, targetChi) {
            if ([8, 0, 4].includes(birthChi) && [2, 3, 4].includes(targetChi)) return true;
            if ([2, 6, 10].includes(birthChi) && [8, 9, 10].includes(targetChi)) return true;
            if ([5, 9, 1].includes(birthChi) && [11, 0, 1].includes(targetChi)) return true;
            if ([11, 3, 7].includes(birthChi) && [5, 6, 7].includes(targetChi)) return true;
            return false;
        }

        function checkKimLau(tuoiMu) {
            let rem = tuoiMu % 9;
            if (rem === 1) return "Kim Lâu Thân (Hại bản thân)";
            if (rem === 3) return "Kim Lâu Thê (Hại vợ/chồng)";
            if (rem === 6) return "Kim Lâu Tử (Hại con cái)";
            if (rem === 8) return "Kim Lâu Súc (Hại gia súc/tài sản)";
            return null;
        }

        const HOANG_OC_NAMES = [
            { name: "Nhất Cát (Tốt)", bad: false },
            { name: "Nhì Nghi (Tốt)", bad: false },
            { name: "Tam Địa Sát (Xấu)", bad: true },
            { name: "Tứ Tấn Tài (Tốt)", bad: false },
            { name: "Ngũ Thọ Tử (Xấu)", bad: true },
            { name: "Lục Hoang Ốc (Xấu)", bad: true }
        ];
        function checkHoangOc(tuoiMu) {
            let chuc = Math.floor(tuoiMu / 10);
            let le = tuoiMu % 10;
            let idx = (chuc - 1 + le) % 6;
            if (idx < 0) idx += 6;
            return HOANG_OC_NAMES[idx];
        }

        /**
         * ============================================================================
         * 5. THUẬT TOÁN TÍNH TRÙNG TANG / NHẬP MỘ / THIÊN DI (THỌ MAI GIA LỄ)
         * ============================================================================
         */
        function calculateTrungTang(tuoiMu, lunarMonth, lunarDay, hourChiIdx, gender) {
            let dir = (gender === "Nam") ? 1 : -1;
            let startPos = (gender === "Nam") ? 2 : 8;

            let chuc = Math.floor(tuoiMu / 10);
            let le = tuoiMu % 10;
            let gioSo = hourChiIdx + 1;

            let posChuc = (startPos + dir * (chuc > 0 ? chuc - 1 : 0) + 120) % 12;
            let posLe = (le > 0) ? (posChuc + dir * (le - 1) + 120) % 12 : posChuc;
            let posThang = (posLe + dir * (lunarMonth - 1) + 120) % 12;
            let posNgay = (posThang + dir * (lunarDay - 1) + 120) % 12;
            let posGio = (posNgay + dir * (gioSo - 1) + 120) % 12;

            const evalCung = (chiIdx) => {
                if ([4, 10, 1, 7].includes(chiIdx)) {
                    return { type: "Nhập Mộ", status: "good", desc: "Rất tốt (Người mất được yên nghỉ, mồ yên mả đẹp)" };
                }
                if ([0, 6, 3, 9].includes(chiIdx)) {
                    return { type: "Thiên Di", status: "neutral", desc: "Bình hòa (Siêu thoát, không phạm trùng)" };
                }
                return { type: "Trùng Tang", status: "bad", desc: "Phạm cung Trùng (Cần chọn ngày giờ đại cát để chế hóa)" };
            };

            return {
                cungTuoi: DIA_CHI[posLe],
                cungThang: DIA_CHI[posThang],
                cungNgay: DIA_CHI[posNgay],
                cungGio: DIA_CHI[posGio],
                resNgay: evalCung(posNgay),
                resGio: evalCung(posGio)
            };
        }

        /**
         * ============================================================================
         * 6. QUY TẮC PHỦ QUYẾT (VETO RULE) & LỌC GIỜ HOÀNG ĐẠO THÔNG MINH THEO TUỔI
         * ============================================================================
         */
        const VETO_STARS_BY_EVENT = {
            general: [
                "Sát Chủ Dương", "Thọ Tử", "Tam Nương", "Nguyệt Kỵ", "Dương Công Kỵ Nhật",
                "Vãng Vong", "Thiên Địa Chuyển Sát", "Thiên Cương", "Hoang Vu",
                "Thiên Lại", "Băng Tiêu Ngọa Hãm", "Nguyệt Hình"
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
                "Phủ Đầu Sát", "Lôi Công", "Hà Khôi", "Tử Khí", "Quan Phù",
                "Tiểu Hồng Sa", "Bạch Hổ"
            ],
            nhap_trach: [
                "Thiên Ôn", "Phi Ma Sát", "Chu Tước Hắc Đạo", "Thiên Tặc",
                "Dương Thác", "Âm Thác", "Tử Khí", "Tiểu Hồng Sa", "Hỏa Tai", "Nguyệt Hỏa"
            ],
            xuat_hanh: [
                "Ngũ Quỷ", "Hoàng Sa", "Kiếp Sát", "Địa Tặc", "Lôi Công",
                "Âm Thác", "Dương Thác", "Xích Khẩu", "Bạch Hổ"
            ],
            mai_tang: [
                "Trùng Tang", "Trùng Phục", "Tam Tang", "Ngũ Hư", "Tứ Thời Đại Mộ",
                "Thổ Cẩm", "Đao Chiêm", "Bạch Hổ", "Huyền Vũ", "Câu Trận", "Sát Chủ Âm"
            ]
        };

        const GIO_SAT_CHU_MAP = {
            0: 6, 6: 6,
            1: 5, 7: 5,
            2: 8, 8: 8,
            3: 9, 9: 9,
            4: 11, 10: 11,
            5: 2, 11: 2
        };

        function filterSmartHoursForAge(birthCanIdx, birthChiIdx, dayCanIdx, dayChiIdx) {
            let hdHours = GIO_HOANG_DAO_MAP[dayChiIdx] || [];
            let satChuHour = GIO_SAT_CHU_MAP[dayChiIdx];
            let validHours = [];

            hdHours.forEach(hChi => {
                if (isLucXung(birthChiIdx, hChi)) return;
                if (isLucHai(birthChiIdx, hChi)) return;
                if (checkDiaChiHinh(birthChiIdx, hChi)) return;
                if (hChi === satChuHour) return;

                let startCan = (dayCanIdx % 5) * 2;
                let hCan = (startCan + hChi) % 10;
                if (isCanKhac(birthCanIdx, hCan) && isLucXung(birthChiIdx, hChi)) return;

                let tag = "";
                let priority = 1;
                if (isCanHop(birthCanIdx, hCan) && (isTamHop(birthChiIdx, hChi) || isLucHop(birthChiIdx, hChi))) {
                    tag = "Thiên Địa Hợp";
                    priority = 4;
                } else if (isTamHop(birthChiIdx, hChi)) {
                    tag = "Tam Hợp Tuổi";
                    priority = 3;
                } else if (isLucHop(birthChiIdx, hChi)) {
                    tag = "Lục Hợp Tuổi";
                    priority = 2;
                }

                validHours.push({
                    chiIdx: hChi,
                    canChi: `${THIEN_CAN[hCan]} ${DIA_CHI[hChi]}`,
                    timeRange: GIO_KHUNG[hChi],
                    tag,
                    priority
                });
            });

            validHours.sort((a, b) => b.priority - a.priority || a.chiIdx - b.chiIdx);
            return validHours;
        }

        function evaluateDayForEvent(eventType, birthCanIdx, birthChiIdx, targetYearCanIdx, targetYearChiIdx, lunarDay, lunarMonth, dayCanIdx, dayChiIdx, jd) {
            let truc = getTruc(lunarMonth, dayChiIdx);
            let hd = getHoangDaoDay(lunarMonth, dayChiIdx);
            let batTu = getNhiThapBatTu(jd);
            let { goodStars, badStars } = analyzeDayNgocHap(lunarDay, lunarMonth, dayCanIdx, dayChiIdx, targetYearCanIdx, targetYearChiIdx);

            let vetoList = [
                ...VETO_STARS_BY_EVENT.general,
                ...(VETO_STARS_BY_EVENT[eventType] || [])
            ];
            let triggeredVetoes = badStars.filter(s => vetoList.includes(s));

            let ageClash = isLucXung(birthChiIdx, dayChiIdx);
            let canClash = isCanKhac(birthCanIdx, dayCanIdx);
            let hinhStr = checkDiaChiHinh(birthChiIdx, dayChiIdx);

            if (ageClash && canClash) {
                triggeredVetoes.unshift(`Thiên Khắc Địa Xung với tuổi ${THIEN_CAN[birthCanIdx]} ${DIA_CHI[birthChiIdx]}`);
            } else if (ageClash) {
                triggeredVetoes.unshift(`Lục Xung tuổi ${DIA_CHI[birthChiIdx]}`);
            }

            if (hinhStr && ["cuoi_hoi", "dong_tho", "nhap_trach", "mai_tang"].includes(eventType)) {
                triggeredVetoes.unshift(`Phạm ${hinhStr}`);
            }

            let validHours = filterSmartHoursForAge(birthCanIdx, birthChiIdx, dayCanIdx, dayChiIdx);

            if (triggeredVetoes.length > 0 || validHours.length === 0) {
                let vetoReason = "";
                if (hd.good && triggeredVetoes.length > 0) {
                    vetoReason = `Dù là ngày ${hd.name} Hoàng Đạo nhưng phạm đại kỵ [${triggeredVetoes.join(", ")}] nên bị phá cách, không nên dùng.`;
                } else if (triggeredVetoes.length > 0) {
                    vetoReason = `Phạm đại kỵ [${triggeredVetoes.join(", ")}] đối với việc này.`;
                } else {
                    vetoReason = `Không tìm thấy khung giờ Hoàng Đạo nào tránh được xung khắc với tuổi ${THIEN_CAN[birthCanIdx]} ${DIA_CHI[birthChiIdx]}.`;
                }

                return {
                    isGood: false,
                    tier: "hung",
                    rating: "Hung / Đại Kỵ",
                    score: -50,
                    truc,
                    hdName: hd.name,
                    hdGood: hd.good,
                    batTu,
                    goodStars,
                    badStars,
                    triggeredVetoes,
                    vetoReason,
                    highlights: [],
                    validHours: []
                };
            }

            let score = hd.good ? 32 : 8;
            let highlights = [];
            if (hd.good) highlights.push(`Ngày ${hd.name} Hoàng Đạo`);
            if (batTu.good) {
                score += 8;
                highlights.push(`Sao ${batTu.name}`);
            }

            if (isCanHop(birthCanIdx, dayCanIdx)) {
                score += 10;
                highlights.push(`Thiên Can tương hợp (${THIEN_CAN[dayCanIdx]})`);
            } else if (canClash) {
                score -= 10;
            }

            if (isTamHop(birthChiIdx, dayChiIdx)) {
                score += 24;
                highlights.push(`Tam hợp tuổi ${DIA_CHI[birthChiIdx]}`);
            } else if (isLucHop(birthChiIdx, dayChiIdx)) {
                score += 24;
                highlights.push(`Lục hợp tuổi ${DIA_CHI[birthChiIdx]}`);
            }

            if (isLucHai(birthChiIdx, dayChiIdx)) score -= 18;
            if (hinhStr) score -= 18;
            if (isLucXung(targetYearChiIdx, dayChiIdx)) score -= 12;

            const birthNapAm = getCanChiNapAmElement(birthCanIdx, birthChiIdx);
            const dayNapAm = getCanChiNapAmElement(dayCanIdx, dayChiIdx);
            const napAmRel = evaluateNapAmRelation(birthNapAm.element, dayNapAm.element);
            score += napAmRel.score;
            if (napAmRel.status === "good") {
                highlights.push(napAmRel.label);
            }

            const preferredTruc = {
                khai_truong: ["Khai", "Thành", "Mãn", "Định"],
                cuoi_hoi: ["Thành", "Định", "Khai", "Mãn"],
                dong_tho: ["Khai", "Kiến", "Thành", "Định"],
                nhap_trach: ["Thành", "Khai", "Mãn", "Định"],
                xuat_hanh: ["Khai", "Thành", "Mãn", "Trừ"],
                mai_tang: ["Trừ", "Phá", "Khai", "Thành", "Mãn"]
            };

            const preferredStars = {
                khai_truong: [
                    "Thiên Tài", "Địa Tài", "Nguyệt Tài", "Lộc Khố", "Thiên Phú", "Thời Đức",
                    "Lục Nghi", "Dữ Tương", "Dân Nhật", "Thiên Đức", "Nguyệt Đức", "Thiên Đức Hợp",
                    "Nguyệt Đức Hợp", "Thiên Quý", "Thiên Quan", "Nguyệt Ân", "Cát Khánh",
                    "U Vi Tinh", "Mãn Đức Tinh", "Tuế Hợp", "Quan Nhật", "Phổ Hộ", "Đại Hồng Sa"
                ],
                cuoi_hoi: [
                    "Thiên Hỷ", "Tam Hợp", "Lục Hợp", "Mẫu Thương", "Ích Hậu", "Tục Thế",
                    "Vương Nhật", "Bất Tương", "Thiên Đức", "Nguyệt Đức", "Thiên Thành",
                    "Thiên Đức Hợp", "Nguyệt Đức Hợp", "Tuế Hợp", "Đại Hồng Sa"
                ],
                dong_tho: [
                    "Sinh Khí", "Thiên Phú", "Thiên Thành", "Ngũ Phú", "Dương Đức",
                    "Nguyệt Không", "Thiên Đức", "Nguyệt Đức", "Thiên Quý", "Cát Khánh", "Đại Hồng Sa"
                ],
                nhap_trach: [
                    "Thiên Phúc", "Sinh Khí", "Thiên Thành", "Ngũ Phú", "Dương Đức",
                    "Thiên Đức", "Nguyệt Đức", "Thiên Quý", "Nguyệt Ân", "Cát Khánh", "Đại Hồng Sa"
                ],
                xuat_hanh: [
                    "Thiên Mã", "Dịch Mã", "Nguyệt Tài", "Thiên Tài", "Thời Đức", "Lục Nghi",
                    "Dữ Tương", "Dân Nhật", "Thiên Hỷ", "Thiên Đức", "Nguyệt Đức", "Quan Nhật", "Phổ Hộ"
                ],
                mai_tang: [
                    "Thiên Phú", "Kính Tâm", "Thiên Đức", "Âm Đức", "Phúc Sinh",
                    "Thiên Xá", "Giải Thần", "Trừ Thần"
                ]
            };

            if ((preferredTruc[eventType] || []).includes(truc)) {
                score += 14;
                highlights.push(`Trực ${truc}`);
            } else if (["Phá", "Bế", "Nguy"].includes(truc) && eventType !== "mai_tang") {
                score -= 18;
            }

            goodStars.forEach(s => {
                if ((preferredStars[eventType] || []).includes(s)) {
                    score += 10;
                    highlights.push(`Cát tinh ${s}`);
                }
            });

            const hasTopBlessing = goodStars.some(s => ["Thiên Đức", "Nguyệt Đức", "Thiên Đức Hợp", "Nguyệt Đức Hợp", "Thiên Xá"].includes(s));
            let tier = "binh_hoa";
            let rating = "Bình Hòa";

            if (!hd.good && !hasTopBlessing) {
                tier = "binh_hoa";
                rating = "Bình Hòa (Hắc Đạo)";
            } else if (hd.good && score >= 62) {
                tier = "dai_cat";
                rating = "Đại Cát";
            } else if (score >= 44) {
                tier = "cat";
                rating = "Cát (Tốt)";
            }

            return {
                isGood: tier === "dai_cat" || tier === "cat",
                tier,
                rating,
                score,
                truc,
                hdName: hd.name,
                hdGood: hd.good,
                batTu,
                goodStars,
                badStars,
                triggeredVetoes: [],
                vetoReason: "",
                highlights: [...new Set(highlights)],
                validHours
            };
        }

        /**
         * ============================================================================
         * 7. KHỞI TẠO GIAO DIỆN & XỬ LÝ SỰ KIỆN NGƯỜI DÙNG
         * ============================================================================
         */
        let lastGeneratedPlainText = "";

        function showToast(message) {
            const container = document.getElementById("toastContainer");
            const toast = document.createElement("div");
            toast.className = "bg-ink-900 text-gold-100 px-4 py-3 rounded-xl shadow-lg border border-gold-500/50 text-sm font-medium flex items-center gap-2 transition-opacity duration-300";
            toast.innerHTML = `<span class="w-2 h-2 rounded-full bg-gold-500"></span><span>${message}</span>`;
            container.appendChild(toast);
            setTimeout(() => {
                toast.style.opacity = "0";
                setTimeout(() => toast.remove(), 300);
            }, 3000);
        }

        function populateSelectOptions() {
            const birthYearEl = document.getElementById("birthYear");
            for (let y = 2026; y >= 1920; y--) {
                let cc = getYearCanChi(y);
                birthYearEl.innerHTML += `<option value="${y}" ${y === 1985 ? "selected" : ""}>${y} (${cc.name})</option>`;
            }

            const deathYearEl = document.getElementById("deathYear");
            for (let y = 2030; y >= 2020; y--) {
                let cc = getYearCanChi(y);
                deathYearEl.innerHTML += `<option value="${y}" ${y === 2026 ? "selected" : ""}>${y} (${cc.name})</option>`;
            }

            const targetYearEl = document.getElementById("targetYear");
            for (let y = 2025; y <= 2030; y++) {
                let cc = getYearCanChi(y);
                targetYearEl.innerHTML += `<option value="${y}" ${y === 2026 ? "selected" : ""}>Năm ${y} (${cc.name})</option>`;
            }

            document.querySelectorAll('input[name="birthCalType"]').forEach(r => {
                r.addEventListener("change", () => refreshCalendarInputs("birth"));
            });
            document.querySelectorAll('input[name="deathCalType"]').forEach(r => {
                r.addEventListener("change", () => refreshCalendarInputs("death"));
            });

            refreshCalendarInputs("birth");
            refreshCalendarInputs("death");
            updateTargetLunarMonths();
        }

        function parseMonthOptionValue(val) {
            if (!val) return { month: 1, leap: 0 };
            if (val.endsWith("L")) {
                return { month: parseInt(val.slice(0, -1), 10), leap: 1 };
            }
            return { month: parseInt(val, 10), leap: 0 };
        }

        function refreshCalendarInputs(prefix) {
            const calType = document.querySelector(`input[name="${prefix}CalType"]:checked`).value;
            const yearEl = document.getElementById(`${prefix}Year`);
            const monthEl = document.getElementById(`${prefix}Month`);
            const prevVal = monthEl.value || "1";
            const year = parseInt(yearEl.value, 10);

            monthEl.innerHTML = "";
            if (calType === "solar") {
                for (let m = 1; m <= 12; m++) {
                    monthEl.innerHTML += `<option value="${m}">Tháng ${m}</option>`;
                }
            } else {
                const leapMonth = getLeapMonthInLunarYear(year);
                for (let m = 1; m <= 12; m++) {
                    const daysNormal = getLunarMonthDays(m, year, 0);
                    monthEl.innerHTML += `<option value="${m}">Tháng ${m} ÂL (${daysNormal} ngày - ${daysNormal === 30 ? 'Đủ' : 'Thiếu'})</option>`;
                    if (leapMonth === m) {
                        const daysLeap = getLunarMonthDays(m, year, 1);
                        monthEl.innerHTML += `<option value="${m}L">Tháng ${m} Nhuận ÂL (${daysLeap} ngày - ${daysLeap === 30 ? 'Đủ' : 'Thiếu'})</option>`;
                    }
                }
            }

            if ([...monthEl.options].some(opt => opt.value === prevVal)) {
                monthEl.value = prevVal;
            }
            updateDayOptions(prefix);
        }

        function updateDayOptions(prefix) {
            const calType = document.querySelector(`input[name="${prefix}CalType"]:checked`).value;
            const year = parseInt(document.getElementById(`${prefix}Year`).value, 10);
            const { month, leap } = parseMonthOptionValue(document.getElementById(`${prefix}Month`).value);
            const dayEl = document.getElementById(`${prefix}Day`);
            const prevDay = parseInt(dayEl.value, 10) || 1;

            const maxDays = (calType === "solar")
                ? getSolarMonthDays(month, year)
                : getLunarMonthDays(month, year, leap);

            dayEl.innerHTML = "";
            for (let d = 1; d <= maxDays; d++) {
                dayEl.innerHTML += `<option value="${d}">Ngày ${d}</option>`;
            }
            dayEl.value = String(Math.min(prevDay, maxDays));
        }

        function updateTargetLunarMonths() {
            const targetYear = parseInt(document.getElementById("targetYear").value, 10);
            const selectEl = document.getElementById("targetLunarMonth");
            const prevVal = selectEl.value || "11";
            const leapMonth = getLeapMonthInLunarYear(targetYear);
            const monthNames = [
                "", "Tháng Giêng", "Tháng Hai", "Tháng Ba", "Tháng Tư", "Tháng Năm", "Tháng Sáu",
                "Tháng Bảy", "Tháng Tám", "Tháng Chín", "Tháng Mười", "Tháng Một", "Tháng Chạp"
            ];

            selectEl.innerHTML = `<option value="0">Tất cả các tháng năm ${targetYear} (Gợi ý tốt nhất)</option>`;
            for (let m = 1; m <= 12; m++) {
                const daysNormal = getLunarMonthDays(m, targetYear, 0);
                selectEl.innerHTML += `<option value="${m}">${monthNames[m]} (T${m} ÂL • ${daysNormal} ngày - ${daysNormal === 30 ? 'Đủ' : 'Thiếu'})</option>`;
                if (leapMonth === m) {
                    const daysLeap = getLunarMonthDays(m, targetYear, 1);
                    selectEl.innerHTML += `<option value="${m}L">${monthNames[m]} Nhuận (T${m} Nhuận ÂL • ${daysLeap} ngày - ${daysLeap === 30 ? 'Đủ' : 'Thiếu'})</option>`;
                }
            }

            if ([...selectEl.options].some(opt => opt.value === prevVal)) {
                selectEl.value = prevVal;
            }
        }

        function toggleEventMode() {
            const eventType = document.getElementById("eventType").value;
            const standardBox = document.getElementById("standardTargetBox");
            const maiTangBox = document.getElementById("maiTangTargetBox");

            if (eventType === "mai_tang") {
                standardBox.classList.add("hidden");
                maiTangBox.classList.remove("hidden");
            } else {
                standardBox.classList.remove("hidden");
                maiTangBox.classList.add("hidden");
            }
        }

        function loadSample(sampleNum) {
            if (sampleNum === 1) {
                document.getElementById("fullName").value = "Trần Minh Quân";
                document.getElementById("gender").value = "Nam";
                document.querySelector('input[name="birthCalType"][value="solar"]').checked = true;
                document.getElementById("birthYear").value = "1985";
                refreshCalendarInputs("birth");
                document.getElementById("birthMonth").value = "8";
                updateDayOptions("birth");
                document.getElementById("birthDay").value = "15";

                document.getElementById("eventType").value = "khai_truong";
                document.getElementById("targetYear").value = "2026";
                updateTargetLunarMonths();
                document.getElementById("targetLunarMonth").value = "11";
                toggleEventMode();
                showToast("Đã nạp Mẫu 1: Tuổi Ất Sửu 1985 tra Khai trương năm 2026");
            } else {
                document.getElementById("fullName").value = "Cụ Nguyễn Văn Thành";
                document.getElementById("gender").value = "Nam";
                document.querySelector('input[name="birthCalType"][value="lunar"]').checked = true;
                document.getElementById("birthYear").value = "1932";
                refreshCalendarInputs("birth");
                document.getElementById("birthMonth").value = "5";
                updateDayOptions("birth");
                document.getElementById("birthDay").value = "10";

                document.getElementById("eventType").value = "mai_tang";
                document.querySelector('input[name="deathCalType"][value="solar"]').checked = true;
                document.getElementById("deathYear").value = "2026";
                refreshCalendarInputs("death");
                document.getElementById("deathMonth").value = "12";
                updateDayOptions("death");
                document.getElementById("deathDay").value = "13";
                document.getElementById("deathHourChi").value = "5";
                toggleEventMode();
                showToast("Đã nạp Mẫu 2: Cụ sinh năm 1932 mất năm 2026 tra Mai táng");
            }
            document.getElementById("trachCatForm").dispatchEvent(new Event("submit"));
        }

        function handleLookup(event) {
            event.preventDefault();
            const fullName = document.getElementById("fullName").value.trim() || "Gia Chủ";
            const gender = document.getElementById("gender").value;
            const birthCalType = document.querySelector('input[name="birthCalType"]:checked').value;
            const bDay = parseInt(document.getElementById("birthDay").value, 10);
            const { month: bMonth, leap: bLeap } = parseMonthOptionValue(document.getElementById("birthMonth").value);
            const bYear = parseInt(document.getElementById("birthYear").value, 10);
            const eventType = document.getElementById("eventType").value;

            let birthSolar, birthLunar;
            if (birthCalType === "solar") {
                birthSolar = [bDay, bMonth, bYear];
                birthLunar = convertSolar2Lunar(bDay, bMonth, bYear);
            } else {
                const maxLunarDays = getLunarMonthDays(bMonth, bYear, bLeap);
                if (bDay > maxLunarDays) {
                    showToast(`Tháng ${bMonth}${bLeap ? ' Nhuận' : ''} ÂL năm ${bYear} là tháng thiếu (chỉ có ${maxLunarDays} ngày)!`);
                    return;
                }
                birthLunar = { day: bDay, month: bMonth, year: bYear, leap: bLeap };
                birthSolar = convertLunar2Solar(bDay, bMonth, bYear, bLeap);
                if (birthSolar[0] === 0) {
                    showToast("Ngày sinh Âm lịch không tồn tại, vui lòng chọn lại!");
                    return;
                }
            }

            const birthYearCC = getYearCanChi(birthLunar.year);
            const resultSection = document.getElementById("resultSection");
            resultSection.classList.remove("hidden");

            if (eventType === "mai_tang") {
                renderMaiTangResult(fullName, gender, birthSolar, birthLunar, birthYearCC);
            } else {
                renderStandardEventResult(fullName, gender, birthSolar, birthLunar, birthYearCC, eventType);
            }

            resultSection.scrollIntoView({ behavior: "smooth", block: "start" });
        }

        function filterDayCards(mode) {
            const cards = document.querySelectorAll(".day-result-card");
            const btnAll = document.getElementById("btnFilterAll");
            const btnGood = document.getElementById("btnFilterGood");

            if (btnAll && btnGood) {
                if (mode === "good") {
                    btnGood.className = "px-3 py-1.5 rounded-lg text-xs font-bold bg-cinnabar-600 text-white transition cursor-pointer";
                    btnAll.className = "px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-ink-700 border border-paper-300 hover:bg-paper-100 transition cursor-pointer";
                } else {
                    btnAll.className = "px-3 py-1.5 rounded-lg text-xs font-bold bg-cinnabar-600 text-white transition cursor-pointer";
                    btnGood.className = "px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-ink-700 border border-paper-300 hover:bg-paper-100 transition cursor-pointer";
                }
            }

            cards.forEach(card => {
                const isGood = card.getAttribute("data-good") === "true";
                if (mode === "good" && !isGood) {
                    card.classList.add("hidden");
                } else {
                    card.classList.remove("hidden");
                }
            });
        }

        function renderStandardEventResult(fullName, gender, birthSolar, birthLunar, birthYearCC, eventType) {
            const targetYear = parseInt(document.getElementById("targetYear").value, 10);
            const targetMonthRaw = document.getElementById("targetLunarMonth").value;
            const targetYearCC = getYearCanChi(targetYear);
            const tuoiMu = targetYear - birthLunar.year + 1;
            const leapMonthInTargetYear = getLeapMonthInLunarYear(targetYear);

            const eventLabels = {
                khai_truong: "Khai Trương, Cầu Tài, Mở Cửa Hàng",
                cuoi_hoi: "Cưới Hỏi (Giá Thú, Ăn Hỏi, Đón Dâu)",
                dong_tho: "Động Thổ, Xây Dựng, Sửa Chữa Nhà",
                nhap_trach: "Nhập Trạch (Về Nhà Mới)",
                xuat_hanh: "Xuất Hành, Đi Xa, Ký Kết"
            };

            const isTamTai = checkTamTai(birthYearCC.chiIdx, targetYearCC.chiIdx);
            const kimLau = checkKimLau(tuoiMu);
            const hoangOc = checkHoangOc(tuoiMu);
            const isYearXung = isLucXung(birthYearCC.chiIdx, targetYearCC.chiIdx);
            const isYearHai = isLucHai(birthYearCC.chiIdx, targetYearCC.chiIdx);

            let yearAdvice = [];
            if (isYearXung) yearAdvice.push(`Phạm Xung Thái Tuế (${birthYearCC.name} xung ${targetYearCC.name})`);
            if (isYearHai) yearAdvice.push(`Phạm Lục Hại (${DIA_CHI[birthYearCC.chiIdx]} hại ${DIA_CHI[targetYearCC.chiIdx]})`);
            if (isTamTai) yearAdvice.push("Phạm hạn Tam Tai");
            if ((eventType === "cuoi_hoi" || eventType === "dong_tho") && kimLau) yearAdvice.push(`Phạm ${kimLau}`);
            if (eventType === "dong_tho" && hoangOc.bad) yearAdvice.push(`Phạm Hoang Ốc: ${hoangOc.name}`);

            let goodMonths = [];
            for (let m = 1; m <= 12; m++) {
                let mCC = getMonthCanChi(m, targetYear);
                if (!isLucXung(birthYearCC.chiIdx, mCC.chiIdx)) {
                    let tag = "";
                    if (isTamHop(birthYearCC.chiIdx, mCC.chiIdx)) tag = "Tam Hợp tuổi";
                    else if (isLucHop(birthYearCC.chiIdx, mCC.chiIdx)) tag = "Lục Hợp tuổi";
                    if (tag) {
                        const leapSuffix = (leapMonthInTargetYear === m) ? " + Tháng Nhuận" : "";
                        goodMonths.push(`Tháng ${m}${leapSuffix} ÂL (${mCC.name} - ${tag})`);
                    }
                }
            }

            let monthListToScan = [];
            if (targetMonthRaw === "0") {
                for (let m = 1; m <= 12; m++) {
                    monthListToScan.push({ month: m, leap: 0 });
                    if (leapMonthInTargetYear === m) {
                        monthListToScan.push({ month: m, leap: 1 });
                    }
                }
            } else {
                monthListToScan.push(parseMonthOptionValue(targetMonthRaw));
            }

            let allScannedDays = [];
            let selectedMonthInfoText = "";

            monthListToScan.forEach(({ month: m, leap }) => {
                const daysInLunarMonth = getLunarMonthDays(m, targetYear, leap);
                if (targetMonthRaw !== "0") {
                    selectedMonthInfoText = `Tháng ${m}${leap ? ' Nhuận' : ''} Âm Lịch (${targetYear}) — Tháng ${daysInLunarMonth === 30 ? 'Đủ (30 ngày)' : 'Thiếu (29 ngày)'}`;
                }

                for (let d = 1; d <= daysInLunarMonth; d++) {
                    let sDate = convertLunar2Solar(d, m, targetYear, leap);
                    if (sDate[0] === 0) continue;
                    let jd = jdFromDate(sDate[0], sDate[1], sDate[2]);
                    let dCC = getDayCanChi(jd);
                    let evalRes = evaluateDayForEvent(
                        eventType,
                        birthYearCC.canIdx,
                        birthYearCC.chiIdx,
                        targetYearCC.canIdx,
                        targetYearCC.chiIdx,
                        d,
                        m,
                        dCC.canIdx,
                        dCC.chiIdx,
                        jd
                    );
                    let jsDate = new Date(sDate[2], sDate[1] - 1, sDate[0]);

                    allScannedDays.push({
                        lunarDay: d,
                        lunarMonth: m,
                        lunarLeap: leap,
                        lunarMonthLabel: `${m}${leap ? ' Nhuận' : ''}`,
                        solarStr: `${String(sDate[0]).padStart(2, '0')}/${String(sDate[1]).padStart(2, '0')}/${sDate[2]}`,
                        weekday: THU_TRONG_TUAN[jsDate.getDay()],
                        dayCanChi: dCC.name,
                        ...evalRes
                    });
                }
            });

            let displayDays = allScannedDays;
            if (targetMonthRaw === "0") {
                displayDays = allScannedDays
                    .filter(d => d.isGood)
                    .sort((a, b) => b.score - a.score)
                    .slice(0, 20);
            }

            const goodCount = displayDays.filter(d => d.isGood).length;
            const birthLunarLeapText = birthLunar.leap ? " Nhuận" : "";

            let plainLines = [
                `PHIẾU TRA CỨU TRẠCH CÁT - NGỌC HẠP THÔNG THƯ (115 THẦN SÁT)`,
                `Họ tên: ${fullName} (${gender})`,
                `Ngày sinh: ${birthSolar[0]}/${birthSolar[1]}/${birthSolar[2]} DL (${birthLunar.day}/${birthLunar.month}${birthLunarLeapText}/${birthLunar.year} ÂL)`,
                `Tuổi Can Chi: ${birthYearCC.name} - Mệnh: ${birthYearCC.napAm}`,
                `Đại sự: ${eventLabels[eventType]} - Năm ${targetYear} (${targetYearCC.name}${leapMonthInTargetYear ? ` - Nhuận tháng ${leapMonthInTargetYear}` : ''} - ${tuoiMu} tuổi mụ)`,
                `Các tháng vượng nhất năm ${targetYear}: ${goodMonths.join(", ") || "Các tháng bình hòa"}`,
                `----------------------------------------`
            ];
            displayDays.filter(d => d.isGood).forEach(item => {
                let hrs = item.validHours.map(h => `${h.canChi} (${h.timeRange})`).join("; ");
                plainLines.push(`• Ngày ${item.lunarDay}/${item.lunarMonthLabel} ÂL (${item.solarStr} DL - ${item.weekday}) - Ngày ${item.dayCanChi} [${item.rating}]: Giờ tốt: ${hrs}`);
            });
            lastGeneratedPlainText = plainLines.join("\n");

            const getBadgeStyle = (tier) => {
                if (tier === "dai_cat") return "bg-cinnabar-600 text-white";
                if (tier === "cat") return "bg-emerald-700 text-white";
                if (tier === "binh_hoa") return "bg-amber-600 text-white";
                return "bg-stone-600 text-white";
            };

            const container = document.getElementById("resultContent");
            container.innerHTML = `
                <!-- 1. Card Bản Mệnh & Đánh Giá Năm -->
                <div class="bg-paper-50 rounded-2xl eastern-border p-6 space-y-5">
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-paper-300 pb-4">
                        <div>
                            <span class="inline-block px-2.5 py-0.5 rounded-md bg-cinnabar-600/10 text-cinnabar-700 text-xs font-bold uppercase tracking-wider mb-1">
                                ${eventLabels[eventType]}
                            </span>
                            <h3 class="font-serif text-2xl font-bold text-ink-900">${fullName} <span class="text-base font-normal text-ink-500">(${gender})</span></h3>
                        </div>
                        <div class="text-left md:text-right">
                            <div class="text-sm font-bold text-cinnabar-700">Tuổi ${birthYearCC.name} (${tuoiMu} tuổi âm năm ${targetYear})</div>
                            <div class="text-xs text-ink-700 font-medium">${birthYearCC.napAm}</div>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                        <div class="p-3.5 rounded-xl bg-paper-100 border border-paper-200">
                            <div class="text-xs text-ink-500">Ngày sinh Dương lịch</div>
                            <div class="font-bold text-ink-900 mt-0.5">${String(birthSolar[0]).padStart(2,'0')}/${String(birthSolar[1]).padStart(2,'0')}/${birthSolar[2]}</div>
                        </div>
                        <div class="p-3.5 rounded-xl bg-paper-100 border border-paper-200">
                            <div class="text-xs text-ink-500">Ngày sinh Âm lịch</div>
                            <div class="font-bold text-ink-900 mt-0.5">${birthLunar.day}/${birthLunar.month}${birthLunarLeapText}/${birthLunar.year} (${birthYearCC.name})</div>
                        </div>
                        <div class="p-3.5 rounded-xl bg-paper-100 border border-paper-200">
                            <div class="text-xs text-ink-500">Năm dự kiến tiến hành</div>
                            <div class="font-bold text-ink-900 mt-0.5">Năm ${targetYear} (${targetYearCC.name}${leapMonthInTargetYear ? ` • Nhuận T${leapMonthInTargetYear}` : ''})</div>
                        </div>
                        <div class="p-3.5 rounded-xl bg-paper-100 border border-paper-200">
                            <div class="text-xs text-ink-500">Tháng đại lợi trong năm</div>
                            <div class="font-bold text-cinnabar-700 mt-0.5">${goodMonths.length > 0 ? goodMonths.join(", ") : "Các tháng bình hòa"}</div>
                        </div>
                    </div>

                    <div class="p-4 rounded-xl ${yearAdvice.length > 0 ? 'bg-amber-50 border border-amber-300' : 'bg-emerald-50 border border-emerald-300'}">
                        <div class="text-sm font-bold ${yearAdvice.length > 0 ? 'text-amber-900' : 'text-emerald-900'}">
                            Luận giải tuổi ${birthYearCC.name} trong năm ${targetYear} (${targetYearCC.name}):
                        </div>
                        <p class="text-xs sm:text-sm mt-1 ${yearAdvice.length > 0 ? 'text-amber-800' : 'text-emerald-800'}">
                            ${yearAdvice.length > 0 
                                ? `Lưu ý: Tuổi của gia chủ gặp <strong>${yearAdvice.join("; ")}</strong>. Việc đại sự vẫn tiến hành được nhưng cần chọn đúng ngày <strong>Đại Cát / Cát</strong> và giờ Hoàng Đạo hợp tuổi dưới đây để hóa giải sát khí.`
                                : `Rất thuận lợi: Tuổi của gia chủ không phạm Tam Tai, Kim Lâu hay Xung Thái Tuế trong năm ${targetYear}. Rất vượng để khởi sự đại cát.`}
                        </p>
                    </div>
                </div>

                <!-- 2. Bảng danh sách ngày & quy tắc phủ quyết -->
                <div class="bg-paper-50 rounded-2xl eastern-border overflow-hidden">
                    <div class="px-6 py-4 bg-paper-100 border-b border-paper-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <h3 class="font-serif font-bold text-lg text-ink-900">
                                ${targetMonthRaw === "0" ? `Top ${goodCount} Ngày Đại Cát & Cát Nhất Năm ${targetYear}${leapMonthInTargetYear ? ` (Gồm tháng ${leapMonthInTargetYear} Nhuận)` : ''}` : `Chi Tiết Ngày Tốt & Xấu ${selectedMonthInfoText}`}
                            </h3>
                            <p class="text-xs text-ink-500 mt-0.5">Đối chiếu đầy đủ 115 Cát Tinh &amp; Hung Tinh theo Ngọc Hạp Thông Thư Triều Nguyễn</p>
                        </div>

                        ${targetMonthRaw !== "0" ? `
                            <div class="flex items-center gap-2 no-print">
                                <button type="button" id="btnFilterGood" onclick="filterDayCards('good')" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-cinnabar-600 text-white transition cursor-pointer">
                                    Chỉ xem ngày Tốt (${goodCount})
                                </button>
                                <button type="button" id="btnFilterAll" onclick="filterDayCards('all')" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-ink-700 border border-paper-300 hover:bg-paper-100 transition cursor-pointer">
                                    Xem cả tháng (${displayDays.length} ngày)
                                </button>
                            </div>
                        ` : ''}
                    </div>

                    <div class="divide-y divide-paper-200">
                        ${displayDays.map(item => {
                            const badgeStyle = getBadgeStyle(item.tier);
                            const cardHiddenClass = (!item.isGood && targetMonthRaw !== "0") ? 'hidden bg-paper-100/70' : 'bg-white hover:bg-paper-50/70';
                            const highlightsHtml = item.highlights.slice(0, 5).map(h => `<span class="px-2 py-0.5 rounded bg-emerald-100/80 text-emerald-900 text-xs font-medium border border-emerald-200">${h}</span>`).join("");
                            const goodStarsText = item.goodStars.length > 0 ? item.goodStars.join(", ") : "Không có cát tinh đặc biệt";
                            const badStarsText = item.badStars.length > 0 ? item.badStars.join(", ") : "Không phạm hung tinh trọng yếu";
                            const detailHtml = item.tier === "hung"
                                ? `<div class="p-3 rounded-xl bg-red-50 border border-cinnabar-600/30 text-xs text-cinnabar-800 font-medium">
                                        <strong>Lý do loại trừ (Phủ quyết):</strong> ${item.vetoReason}
                                   </div>`
                                : `<div class="bg-paper-50 p-3.5 rounded-xl border border-paper-200">
                                        <div class="text-xs font-bold text-ink-700 mb-2 flex items-center gap-1.5">
                                            <span>Giờ Hoàng Đạo đã lọc xung khắc &amp; Sát Chủ cho tuổi ${birthYearCC.name}:</span>
                                        </div>
                                        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                            ${item.validHours.map(h => `
                                                <div class="px-3 py-2 rounded-lg bg-white border border-paper-200 flex items-center justify-between text-xs">
                                                    <div>
                                                        <span class="font-bold text-ink-900">Giờ ${h.canChi}</span>
                                                        <span class="text-ink-500 block sm:inline sm:ml-1">(${h.timeRange})</span>
                                                    </div>
                                                    ${h.tag ? `<span class="px-1.5 py-0.5 rounded bg-cinnabar-600/10 text-cinnabar-700 font-bold text-[10px]">${h.tag}</span>` : ''}
                                                </div>
                                            `).join("")}
                                        </div>
                                   </div>`;

                            return `
                                <div data-good="${item.isGood}" class="day-result-card p-5 transition space-y-3 ${cardHiddenClass}">
                                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                        <div class="flex items-center gap-3">
                                            <span class="px-3 py-1 rounded-lg text-xs font-bold shrink-0 ${badgeStyle}">
                                                ${item.rating}
                                            </span>
                                            <div>
                                                <div class="font-bold text-base text-ink-900">
                                                    Ngày ${item.lunarDay}/${item.lunarMonthLabel} Âm lịch <span class="text-cinnabar-700">(Ngày ${item.dayCanChi})</span>
                                                </div>
                                                <div class="text-xs text-ink-500">
                                                    Dương lịch: <strong>${item.solarStr}</strong> (${item.weekday}) • Trực <strong>${item.truc}</strong> • Sao <strong>${item.batTu.name}</strong> • ${item.hdName} (${item.hdGood ? 'Hoàng Đạo' : 'Hắc Đạo'})
                                                </div>
                                            </div>
                                        </div>
                                        <div class="flex flex-wrap gap-1.5">${highlightsHtml}</div>
                                    </div>
                                    <div class="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                                        <div class="px-3 py-2 rounded-lg bg-emerald-50/60 border border-emerald-200/80 text-emerald-900">
                                            <strong>Cát tinh (${item.goodStars.length}):</strong> ${goodStarsText}
                                        </div>
                                        <div class="px-3 py-2 rounded-lg bg-red-50/60 border border-red-200/80 text-cinnabar-800">
                                            <strong>Hung tinh / Thần sát (${item.badStars.length}):</strong> ${badStarsText}
                                        </div>
                                    </div>
                                    ${detailHtml}
                                </div>
                            `;
                        }).join("")}
                    </div>
                </div>
            `;
        }

        function renderMaiTangResult(fullName, gender, birthSolar, birthLunar, birthYearCC) {
            const deathCalType = document.querySelector('input[name="deathCalType"]:checked').value;
            const dDay = parseInt(document.getElementById("deathDay").value, 10);
            const { month: dMonth, leap: dLeap } = parseMonthOptionValue(document.getElementById("deathMonth").value);
            const dYear = parseInt(document.getElementById("deathYear").value, 10);
            const deathHourChi = parseInt(document.getElementById("deathHourChi").value, 10);

            let deathSolar, deathLunar;
            if (deathCalType === "solar") {
                deathSolar = [dDay, dMonth, dYear];
                deathLunar = convertSolar2Lunar(dDay, dMonth, dYear);
            } else {
                const maxDeathLunarDays = getLunarMonthDays(dMonth, dYear, dLeap);
                if (dDay > maxDeathLunarDays) {
                    showToast(`Tháng ${dMonth}${dLeap ? ' Nhuận' : ''} ÂL năm ${dYear} chỉ có ${maxDeathLunarDays} ngày (tháng thiếu)!`);
                    return;
                }
                deathLunar = { day: dDay, month: dMonth, year: dYear, leap: dLeap };
                deathSolar = convertLunar2Solar(dDay, dMonth, dYear, dLeap);
                if (deathSolar[0] === 0) {
                    showToast("Ngày Âm lịch mất/lễ không hợp lệ, vui lòng kiểm tra lại!");
                    return;
                }
            }

            const huongTho = deathLunar.year - birthLunar.year + 1;
            const deathJD = jdFromDate(deathSolar[0], deathSolar[1], deathSolar[2]);
            const deathDayCC = getDayCanChi(deathJD);

            const trungTangInfo = calculateTrungTang(huongTho, deathLunar.month, deathLunar.day, deathHourChi, gender);

            let dayCandidates = [];
            for (let offset = 0; offset <= 3; offset++) {
                let jd = deathJD + offset;
                let sDate = jdToDate(jd);
                let lDate = convertSolar2Lunar(sDate[0], sDate[1], sDate[2]);
                let lYearCC = getYearCanChi(lDate.year);
                let dCC = getDayCanChi(jd);
                let truc = getTruc(lDate.month, dCC.chiIdx);
                let hd = getHoangDaoDay(lDate.month, dCC.chiIdx);
                let batTu = getNhiThapBatTu(jd);
                let { goodStars, badStars } = analyzeDayNgocHap(lDate.day, lDate.month, dCC.canIdx, dCC.chiIdx, lYearCC.canIdx, lYearCC.chiIdx);

                let vetoList = [
                    ...VETO_STARS_BY_EVENT.general,
                    ...VETO_STARS_BY_EVENT.mai_tang
                ];
                let warnings = badStars.filter(s => vetoList.includes(s));
                let ageClash = isLucXung(birthYearCC.chiIdx, dCC.chiIdx);
                let canClash = isCanKhac(birthYearCC.canIdx, dCC.canIdx);
                let hinhStr = checkDiaChiHinh(birthYearCC.chiIdx, dCC.chiIdx);

                if (ageClash && canClash) {
                    warnings.unshift(`Thiên Khắc Địa Xung tuổi ${birthYearCC.name}`);
                } else if (ageClash) {
                    warnings.unshift(`Lục Xung tuổi ${DIA_CHI[birthYearCC.chiIdx]}`);
                }
                if (hinhStr) {
                    warnings.unshift(`Phạm ${hinhStr}`);
                }

                let validHours = filterSmartHoursForAge(birthYearCC.canIdx, birthYearCC.chiIdx, dCC.canIdx, dCC.chiIdx);

                let khamLiemHours = validHours.slice(0, Math.max(1, Math.ceil(validHours.length / 2)));
                let haHuyetHours = validHours.slice(Math.max(0, Math.floor(validHours.length / 2)));

                let clashDayChi = DIA_CHI[(dCC.chiIdx + 6) % 12];
                let clashDeceasedChi = DIA_CHI[(birthYearCC.chiIdx + 6) % 12];
                let avoidAges = [...new Set([clashDayChi, clashDeceasedChi])].map(c => `Tuổi ${c}`).join(", ");

                let isRecommended = warnings.length === 0 && validHours.length > 0;
                let vetoExplain = "";
                if (!isRecommended) {
                    if (hd.good && warnings.length > 0) {
                        vetoExplain = `Dù là ngày ${hd.name} Hoàng Đạo nhưng phạm đại kỵ tang lễ [${warnings.join(", ")}] nên bị phá cách, không dùng để an táng.`;
                    } else if (warnings.length > 0) {
                        vetoExplain = `Phạm đại kỵ tang lễ [${warnings.join(", ")}].`;
                    } else {
                        vetoExplain = `Không có giờ Hoàng Đạo phù hợp tuổi người mất.`;
                    }
                }

                dayCandidates.push({
                    offset,
                    solarStr: `${String(sDate[0]).padStart(2,'0')}/${String(sDate[1]).padStart(2,'0')}/${sDate[2]}`,
                    lunarStr: `${lDate.day}/${lDate.month}${lDate.leap ? ' Nhuận' : ''}/${lDate.year}`,
                    dayCanChi: dCC.name,
                    truc,
                    batTu,
                    hdName: hd.name,
                    hdGood: hd.good,
                    goodStars,
                    badStars,
                    warnings,
                    vetoExplain,
                    isRecommended,
                    validHours,
                    khamLiemHours,
                    haHuyetHours,
                    avoidAges
                });
            }

            const selectedDayReport = dayCandidates[0];
            const bestDays = dayCandidates.filter(d => d.isRecommended);
            const deathLunarLeapText = deathLunar.leap ? " Nhuận" : "";

            let plainLines = [
                `PHIẾU TRA CỨU TANG LỄ & AN TÁNG (THỌ MAI GIA LỄ - NGỌC HẠP THÔNG THƯ 115 THẦN SÁT)`,
                `Người quá cố: ${fullName} (${gender})`,
                `Sinh năm: ${birthLunar.year} (${birthYearCC.name} - ${birthYearCC.napAm})`,
                `Mất/Lễ ngày: ${deathSolar[0]}/${deathSolar[1]}/${deathSolar[2]} DL (${deathLunar.day}/${deathLunar.month}${deathLunarLeapText}/${deathLunar.year} ÂL - Ngày ${deathDayCC.name})`,
                `Hưởng thọ/dương: ${huongTho} tuổi âm`,
                `Bấm cung Trùng Tang: Cung Ngày [${trungTangInfo.cungNgay} - ${trungTangInfo.resNgay.type}], Cung Giờ [${trungTangInfo.cungGio} - ${trungTangInfo.resGio.type}]`,
                `----------------------------------------`
            ];
            bestDays.forEach(d => {
                plainLines.push(`• Ngày tốt: ${d.lunarStr} ÂL (${d.solarStr} DL - Ngày ${d.dayCanChi})`);
                plainLines.push(`  - Giờ Khâm liệm / Nhập quan: ${d.khamLiemHours.map(h => h.canChi + ' (' + h.timeRange + ')').join(', ')}`);
                plainLines.push(`  - Giờ Di quan / Hạ huyệt: ${d.haHuyetHours.map(h => h.canChi + ' (' + h.timeRange + ')').join(', ')}`);
                plainLines.push(`  - Tuổi tránh mặt lúc hạ huyệt: ${d.avoidAges}`);
            });
            lastGeneratedPlainText = plainLines.join("\n");

            const container = document.getElementById("resultContent");
            container.innerHTML = `
                <!-- 1. Thông tin người quá cố & Bấm cung Trùng Tang / Nhập Mộ -->
                <div class="bg-paper-50 rounded-2xl eastern-border p-6 space-y-5">
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-paper-300 pb-4">
                        <div>
                            <span class="inline-block px-2.5 py-0.5 rounded-md bg-ink-900 text-gold-100 text-xs font-bold uppercase tracking-wider mb-1">
                                Nghi Lễ Tang Chế &amp; An Táng
                            </span>
                            <h3 class="font-serif text-2xl font-bold text-ink-900">${fullName} <span class="text-base font-normal text-ink-500">(${gender})</span></h3>
                        </div>
                        <div class="text-left md:text-right">
                            <div class="text-sm font-bold text-cinnabar-700">Tuổi ${birthYearCC.name} • Hưởng ${huongTho} tuổi âm</div>
                            <div class="text-xs text-ink-700 font-medium">Bản mệnh: ${birthYearCC.napAm}</div>
                        </div>
                    </div>

                    <div class="p-4 rounded-xl bg-paper-100 border border-paper-300 space-y-3">
                        <div class="flex items-center justify-between">
                            <h4 class="font-serif font-bold text-base text-ink-900">1. Luận Cung Nhập Mộ / Trùng Tang (Theo Thọ Mai Gia Lễ)</h4>
                            <span class="text-xs text-ink-500">${gender === 'Nam' ? 'Nam khởi Dần đếm thuận' : 'Nữ khởi Thân đếm nghịch'}</span>
                        </div>
                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                            <div class="p-3 rounded-lg bg-white border border-paper-200">
                                <span class="text-ink-500 block">Cung Tuổi (${huongTho}t)</span>
                                <strong class="text-sm text-ink-900">Cung ${trungTangInfo.cungTuoi}</strong>
                            </div>
                            <div class="p-3 rounded-lg bg-white border border-paper-200">
                                <span class="text-ink-500 block">Cung Tháng (${deathLunar.month} ÂL)</span>
                                <strong class="text-sm text-ink-900">Cung ${trungTangInfo.cungThang}</strong>
                            </div>
                            <div class="p-3 rounded-lg bg-white border ${trungTangInfo.resNgay.status === 'good' ? 'border-emerald-400 bg-emerald-50/40' : (trungTangInfo.resNgay.status === 'bad' ? 'border-cinnabar-600 bg-red-50/40' : 'border-paper-200')}">
                                <span class="text-ink-500 block">Cung Ngày (${deathLunar.day} ÂL)</span>
                                <strong class="text-sm text-ink-900">Cung ${trungTangInfo.cungNgay} — ${trungTangInfo.resNgay.type}</strong>
                            </div>
                            <div class="p-3 rounded-lg bg-white border ${trungTangInfo.resGio.status === 'good' ? 'border-emerald-400 bg-emerald-50/40' : (trungTangInfo.resGio.status === 'bad' ? 'border-cinnabar-600 bg-red-50/40' : 'border-paper-200')}">
                                <span class="text-ink-500 block">Cung Giờ (${DIA_CHI[deathHourChi]})</span>
                                <strong class="text-sm text-ink-900">Cung ${trungTangInfo.cungGio} — ${trungTangInfo.resGio.type}</strong>
                            </div>
                        </div>
                        <p class="text-xs text-ink-700 leading-relaxed">
                            <strong>Kết luận cung:</strong> Ngày mất rơi vào cung <strong>${trungTangInfo.resNgay.type}</strong> (${trungTangInfo.resNgay.desc}); Giờ mất rơi vào cung <strong>${trungTangInfo.resGio.type}</strong> (${trungTangInfo.resGio.desc}).
                        </p>
                    </div>

                    <div class="p-4 rounded-xl ${selectedDayReport.isRecommended ? 'bg-emerald-50 border border-emerald-300' : 'bg-red-50 border border-cinnabar-600/40'}">
                        <div class="font-bold text-sm ${selectedDayReport.isRecommended ? 'text-emerald-900' : 'text-cinnabar-800'}">
                            2. Kiểm tra ngày đã chọn: ${selectedDayReport.lunarStr} ÂL (${selectedDayReport.solarStr} DL — Ngày ${selectedDayReport.dayCanChi})
                        </div>
                        <p class="text-xs sm:text-sm mt-1 ${selectedDayReport.isRecommended ? 'text-emerald-800' : 'text-cinnabar-700'}">
                            ${selectedDayReport.isRecommended 
                                ? `Ngày này <strong>ĐẠT CHUẨN AN TÁNG</strong> (Không phạm Sát Chủ Âm, Trùng Tang, Trùng Phục, Tam Tang, Tứ Thời Đại Mộ, Đao Chiêm, Bạch Hổ, Huyền Vũ, Câu Trận hay Lục Xung tuổi ${birthYearCC.name}).`
                                : `Cảnh báo Phủ Quyết: ${selectedDayReport.vetoExplain} Gia đình nên chọn ngày tốt kế tiếp trong bảng dưới đây để làm lễ Di quan & Hạ huyệt.`}
                        </p>
                    </div>
                </div>

                <!-- 2. Bảng chi tiết Giờ Khâm Liệm, Di Quan & Hạ Huyệt -->
                <div class="bg-paper-50 rounded-2xl eastern-border overflow-hidden">
                    <div class="px-6 py-4 bg-paper-100 border-b border-paper-300">
                        <h3 class="font-serif font-bold text-lg text-ink-900">
                            Lịch Trình Giờ Tốt Khâm Liệm, Di Quan &amp; Hạ Huyệt (Ngày Đã Chọn + 3 Ngày Kế Tiếp)
                        </h3>
                        <p class="text-xs text-ink-500 mt-0.5">Đã đối chiếu đầy đủ 115 Thần Sát Ngọc Hạp Thông Thư Triều Nguyễn và lọc bỏ giờ xung tuổi ${birthYearCC.name}</p>
                    </div>

                    <div class="divide-y divide-paper-200">
                        ${dayCandidates.map(d => {
                            const statusBadgeClass = d.isRecommended ? 'bg-emerald-700 text-white' : 'bg-cinnabar-600 text-white';
                            const statusLabel = d.isRecommended ? 'Tốt Cho An Táng' : 'Đại Kỵ / Nên Tránh';
                            const offsetLabel = d.offset === 0
                                ? '<span class="ml-1 text-xs font-normal text-ink-500">[Ngày đang chọn]</span>'
                                : `<span class="ml-1 text-xs font-normal text-ink-500">[+${d.offset} ngày]</span>`;
                            const goodStarsText = d.goodStars.length > 0 ? d.goodStars.join(", ") : "Thanh tịnh, không có cát tinh đặc biệt";
                            const badStarsText = d.badStars.length > 0 ? d.badStars.join(", ") : "Không phạm hung tinh trọng yếu";

                            const scheduleHtml = !d.isRecommended
                                ? `<div class="p-3 rounded-xl bg-red-50 border border-cinnabar-600/30 text-xs text-cinnabar-800 font-medium">
                                        <strong>Lý do loại trừ:</strong> ${d.vetoExplain}
                                   </div>`
                                : `<div class="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                                        <div class="p-3.5 rounded-xl bg-paper-50 border border-paper-300">
                                            <div class="text-xs font-bold text-ink-900 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                                                <span class="w-2 h-2 rounded-full bg-gold-600"></span>
                                                Giờ Tốt Khâm Liệm / Nhập Quan:
                                            </div>
                                            <div class="space-y-1.5">
                                                ${d.khamLiemHours.map(h => `
                                                    <div class="text-xs flex items-center justify-between bg-white px-2.5 py-1.5 rounded border border-paper-200">
                                                        <span class="font-bold text-ink-900">Giờ ${h.canChi} (${h.timeRange})</span>
                                                        ${h.tag ? `<span class="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">${h.tag}</span>` : '<span class="text-[10px] text-ink-500">Hoàng đạo</span>'}
                                                    </div>
                                                `).join("")}
                                            </div>
                                        </div>
                                        <div class="p-3.5 rounded-xl bg-paper-50 border border-paper-300">
                                            <div class="text-xs font-bold text-cinnabar-700 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                                                <span class="w-2 h-2 rounded-full bg-cinnabar-600"></span>
                                                Giờ Tốt Di Quan / Hạ Huyệt (An Táng):
                                            </div>
                                            <div class="space-y-1.5">
                                                ${d.haHuyetHours.map(h => `
                                                    <div class="text-xs flex items-center justify-between bg-white px-2.5 py-1.5 rounded border border-paper-200">
                                                        <span class="font-bold text-ink-900">Giờ ${h.canChi} (${h.timeRange})</span>
                                                        ${h.tag ? `<span class="text-[10px] font-bold text-cinnabar-700 bg-red-50 px-1.5 py-0.5 rounded">${h.tag}</span>` : '<span class="text-[10px] text-ink-500">Hoàng đạo</span>'}
                                                    </div>
                                                `).join("")}
                                            </div>
                                        </div>
                                   </div>
                                   <div class="px-3.5 py-2.5 rounded-xl bg-amber-50/90 border border-amber-300 text-xs text-amber-900">
                                        <strong>Lưu ý nghi lễ hạ huyệt:</strong> Những người thuộc <strong>${d.avoidAges}</strong> (xung khắc với ngày lễ hoặc tuổi người quá cố) nên tạm lánh mặt quay lưng lại trong khoảnh khắc hạ huyệt để tránh xung sát.
                                   </div>`;

                            return `
                                <div class="p-5 ${d.isRecommended ? 'bg-white' : 'bg-paper-100/70'} space-y-3">
                                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                        <div class="flex items-center gap-3">
                                            <span class="px-3 py-1 rounded-lg text-xs font-bold ${statusBadgeClass}">
                                                ${statusLabel}
                                            </span>
                                            <div>
                                                <div class="font-bold text-base text-ink-900">
                                                    Ngày ${d.lunarStr} Âm lịch <span class="text-cinnabar-700">(Ngày ${d.dayCanChi})</span>
                                                    ${offsetLabel}
                                                </div>
                                                <div class="text-xs text-ink-500">
                                                    Dương lịch: <strong>${d.solarStr}</strong> • Trực <strong>${d.truc}</strong> • Sao <strong>${d.batTu.name}</strong> • ${d.hdName} (${d.hdGood ? 'Hoàng Đạo' : 'Hắc Đạo'})
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div class="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                                        <div class="px-3 py-2 rounded-lg bg-emerald-50/60 border border-emerald-200/80 text-emerald-900">
                                            <strong>Cát tinh (${d.goodStars.length}):</strong> ${goodStarsText}
                                        </div>
                                        <div class="px-3 py-2 rounded-lg bg-red-50/60 border border-red-200/80 text-cinnabar-800">
                                            <strong>Hung tinh / Thần sát (${d.badStars.length}):</strong> ${badStarsText}
                                        </div>
                                    </div>
                                    ${scheduleHtml}
                                </div>
                            `;
                        }).join("")}
                    </div>
                </div>
            `;
        }

        function copyResultText() {
            if (!lastGeneratedPlainText) return;
            const textArea = document.createElement("textarea");
            textArea.value = lastGeneratedPlainText;
            textArea.style.position = "fixed";
            textArea.style.left = "-9999px";
            document.body.appendChild(textArea);
            textArea.select();
            try {
                document.execCommand("copy");
                showToast("Đã sao chép toàn bộ phiếu kết quả vào bộ nhớ tạm!");
            } catch (err) {
                showToast("Không thể sao chép tự động, vui lòng bôi đen văn bản.");
            }
            document.body.removeChild(textArea);
        }

        window.addEventListener("DOMContentLoaded", function () {
            populateSelectOptions();
            toggleEventMode();
        });
