# Chalet Booking — სტრუქტურა

## ფაილები და მიზნები

### `src/App.jsx`
- მთავარი კომპონენტი, state მართვა (rooms, bookings, currentMonth, modals)
- localStorage-თან სინქრონიზაცია (useEffect)
- saveBooking, deleteBooking, handleImport
- სტატისტიკის გამოთვლა (stats, monthStats)
- კონფლიქტის შემოწმება saveBooking-ში

### `src/data/storage.js`
- **localStorage**: loadRooms, saveRooms, loadBookings, saveBookings, loadCurrentMonth, saveCurrentMonth
- **Export/Import**: exportData (JSON string), importData (parse + validate)

### `src/data/conflict.js`
- **Conflict detection**: hasConflict(roomId, checkIn, checkOut, excludeBookingId, bookings)
- აქტიური = დაჯავშნილი | ჩასახლებული
- გაუქმებული და გასული არ ბლოკავენ

### `src/data/utils.js`
- countNights, getEffectiveStatus (ავტო "გასული"), toDateKey, isDateInRange
- getNightsInMonth (cross-month ჯავშნებისთვის)
- formatCurrency, getMonthName

### `src/data/defaults.js`
- createDefaultRooms() — 11 ნომერი
- BOOKING_STATUSES, BOOKING_SOURCES

### `src/components/Dashboard.jsx`
- თვის ნავიგაცია, ძებნა, "ახალი ჯავშანი", "ბეჭდვა"
- სტატისტიკის ბარათები

### `src/components/CalendarGrid.jsx`
- **Calendar grid**: 11 ნომერი × თვის დღეები
- უჯრის ფერები: თავისუფალი, დაჯავშნილი, ჩასახლებული, გაუქმებული, რემონტზე
- ძებნის highlight (searchMatchIds)
- Cell click → BookingModal (ახალი ან რედაქტირება)

### `src/components/BookingModal.jsx`
- ჯავშნის ფორმა (ყველა ველი)
- ვალიდაცია, conflict → onSave-ში
- ავტო გამოთვლები: ღამეები, ჯამური, დარჩენილი, გადახდის სტატუსი

### `src/components/SettingsModal.jsx`
- ნომრების რედაქტირება (სახელი, ტევადობა, ფასი, სტატუსი)
- **Export JSON** / **Import JSON**

### `src/components/PrintReport.jsx`
- ბეჭდვის რეჟიმის ცხრილი და შეჯამება

### `src/components/Summary.jsx`
- თვის შეჯამება: შემოსავალი, მიღებული, დარჩენილი, ღამეები, დატვირთულობა %

---

## გაშვება

```bash
npm install
npm run dev
```

შემდეგ გახსენით http://localhost:5173
