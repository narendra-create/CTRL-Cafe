## Tasks to complete

# Backend Tasks

- [x] add email send logic for register page
- [x] add seat booking page api's or controllers
- [x] controller/server actions for adding new food items
- [x] controller/server actions for adding new devices
- [x] controller/server actions for adding new time slots
- [x] MOST IMPORTENT - Set admin account type in supabase getclaims, see the latest note
- [x] function for deleting, updating and getting timeslots
- [x] function booking history, current bookings etc
- [x] cloudinary image upload system for fooditems
- [x] find api for seeing games
- [x] schema for available games
- [x] controller for adding available games and linking them to devices
- [x] Make a sytem for linking games with devices
- [x] Add point system for each user and make a server action for adding/redeeming points.
- [x] see rewardActions and complete it
- [x] Complete login and register page with supabase claims
- [x] add safeparse in all controllers
- [x] Check Seat hold controller for mistakes
- [x] add pagination where needed
- [x] make controller for unlinking/updating linked games
- [x] controller for booking the holded seat
- [x] Optimize the bookSeat() controller - remove some code from transection to make it light
- [x] verifypayment controller
- [x] integrate retry payment or retry pending booking inside bookSeat()
- [x] webhook for razropay
- [x] controller for checking if user has any pending booking on first load
- [x] controller for checking booking details using bookingId and user to show on review screen if not provided in frontend or page refreshed
- [x] controller for getting deviceGames
- [x] make controller for getting all available games without devices
- [x] fix eslint issues
- [x] Controller file for fetching reward Points
- [x] Make controller for getting profile details
- [x] Controller functions for updating user details and deleting account
- [x] Account connecting logic in settings page
- [x] refactor seat booking by adding a new table for different units
- [x] replace logic on controllers for making space for gameStations table
- [x] Get booked seats
- [x] IMPORTENT = make bookingController capable of handling many devices and stations booking at once
- [x] review bookingcontroller function - holdseat and bookseat and verifypayment then move to the next task
- [x] add a seed file for devices + games + some bookings and fooditem
- [x] test the booking system from start to end
- [x] Save bookingdetails to localstorage to prevent data loss on refresh for /book pages
- [x] add razorpay sdk open in handleBook function of sidebar
- [x] Add a controller to check scanned booking if it is okey or not
- [x] Make functions for rewards page (generateRedeemCode, getMyRedeemCodes)
- [x] Make A table for redeem codes on schema
- [x] Add some values in bookings table for offline bookings
- [x] Make controller functions for admin to register walk in bookings
- [x] Wire up redeemRewards in book page
- [x] Update BookingTypes
- [x] Wireup admin dashboard with essential functions and real data
- [x] make upcoming bookings function strict by allowing only today's bookings or 12 hours
- [x] add a option to enter paid amount in offline bookings for better logging
- [x] Create a function to get Ongoing slots and time left for admin only
- [ ] Make a feature for users to add more stations or food items after seat is held or pending before payment 
- [x] make route for getting games from rawg api
- [x] wire up browsegames api in managegames page
- [x] save choosen games to database on submit
- [x] Change schema to take array of genre instead of one
- [x] Fix id undefined type error in gamecard
- [x] Rate Limit Controller function
- [x] Add protected folder pages on proxy so that unauthenticated users can't enter
- [x] supabase broadcastSeatChange creation
- [x] supabase broadcastSeatChange function implementation in controllers and api
- [x] supabase realtime usage in book page

## Importent on 09/11/2026

- [x] check the many to many reletions new code for console and gaames linking
- [x] Run generate and migrate command for current changes before any new changes

# Frontend Tasks

- [x] complete the game card ui and logic
- [x] check if theme change button is still in dropdown
- [x] complete second stage of homepage - Add filtergrid in homepage and detail card
- [x] complete the hooksection in homepage
- [x] add gamecard into grid in add games card
- [x] make device card
- [x] Make foodItems card with image, name, description etc - see the fooditems table in schema file in src/db for more details.
- [x] Make Game Card for showing game catalogue see schema file for more detail.
- [x] Make homepage UI.
- [x] Add a theme changing button
- [x] Make a minimal navbar.
- [x] Make the rewards page.
- [x] Add goodlooking react icons in all pages.
- [x] add cloudinary signature generate in frontend
- [x] add cloudinary image upload then food item upload in fooditems page of frontend
- [x] fix layout issue in register page
- [x] Make Footer
- [x] Wire up new profile controller functions in setttings page
- [x] add checks in booking page for date, time, user logged in or not
- [x] make handlesubmit in sidebar
- [x] implement url based stages of booking
- [x] add use context for booking page
- [x] add getDevices function in booking page
- [x] wire up bookingclient to show real data instead of mock data
- [x] add foodItems showing section in the sidebar below devices
- [x] add seed file for foodItems
- [x] seed file for devices and other things
- [x] redirect user to /book if booking id not provided in /snacks and /review endpoints
- [x] Test this flow = Select device - choose snacks - review page - pay
- [x] add players rate too in grandtotal in sidebar
- [x] add skeletons for booking pages - /book, /snacks and /review
- [x] wire up cancel booking logic in cancel button
- [x] Make Payment Success and Failure pages'
- [x] redirect user to booking details when payment succeeds
- [x] update review page, remove placeholder games from devices
- [x] remove booking id in snacks page
- [x] remove extra cancel button from review page
- [x] make /currentBooking/[bookingId] page
- [x] add /book/snacks and review pages into proxy
- [x] Hide error automatically after 2 seconds in booking sidebar
- [x] Automatically select current time in starttime and block past times so that user never gets starttime must be in future error
- [x] Increase Text sizes in settings page
- [x] complete BookingTicketCard ui
- [x] Add real data fetch in booking ticketcard and make Booking Details page for it
- [x] Make Booking Ticket Scanner page for admin
- [x] Update booking Details response object acording to ticket card
- [x] Fix the both copy button checked upon pressing one issue
- [x] Add retry booking feature in frontend
- [x] Wire up rewards page
- [x] Add a input for redeem code on book page
- [x] send redeemcode with booking function when provided
- [x] show success page without opening razorpay when redeemCode covers total amount fully
- [x] Dont open razorpay popup when razorpay order id not recieved and show success screen if it has redeemcodeid
- [x] Set totalAmount to orignal price and paidamount to final price when booking
- [x] Make admin dashboard ui
- [x] Test the scan ticket feature in desktop
- [x] Make user Dashboard(home) page
- [x] Remove +91 from phone input since phone input only takes 10 digit not 12
- [x] Gray out booked stations in admin dashboard to avoid any conflict
- [x] Make texts of navbar and avatarDropdown black when user visits dashboard
- [x] make a new button "Skip to snacks" when user has selected stations already
- [x] Clear the foodItems after booking succeeds or cancelled
- [x] Complete manage games page
- [x] Add logic for choosing games, submit and page next or previous
- [x] add devices in managegames page
- [x] Hide or gray out games selection if admin hasen't selected device
- [x] fix-- when gameCard flipped nothing shows
- [x] Fix -- Games are still old when page changed
- [x] FIX-- fix the next js size warning on managegame page's images
- [x] Implement this feature - if selected game and device already linked show linked pill on both and disable link games button
- [x] BUG - When selected already linked game devicecard disabled but after selecting a game which is not linked while the linked game is selected the device card re-enabled --FIX THIS
- [x] Make managefoods page
- [x] Connect backend controllers with manage foods page
- [x] Make Unlinking Feature on manageGames page (give admin a select box where he can choose if he wants to link the game or unlink, handle gray out logic conditionally)
- [x] Make ManageDevices page
- [x] connect controllers with managedevices
- [x] Make bookings page for admin (he sees all bookings and their timings for 30 days future)
- [x] Make booking history page for admin where he sees past bookings and customer phone and name
- [x] Fix bugs of new created functions in bookingController file
- [x] Rate limit in auth pages and other sensitive pages
- [x] Add redis cache and conflict prevention in book page

## Functions/APIs for rate Limiting
1. checkRedeemCode function
2. checkBookingConflic function
3. Email things
4. Forgot password
5. HoldSeat.

## Functions/Sections for Real time connectivity
1. getFreeSeatsCount on homepage
2. Notifying admin about ending sessions 5 minutes earlier

## Run this checklist after deployement

- [x] Run sql code for triggers and hooks in supabase dashboard
- [ ] Enable OAuth in supabase
- [ ] Enable Manual linking by going into - Authentication > Providers
- [x] Update otp verification email template - privacy policy link and ctrl cafe logo
- [x] cron jobs for cleaning hold/pending status bookings and their bookingStation table rows
- [ ]  Make a cron job for updating completed bookings statuses from confirmed to completed

#### Version 2 update features

- [ ] Subscription plans
- [ ] Admin gets notification when player has 5 minutes left for their playsession

#### Version 3 update features

- [ ] Smart Platform filter for adding games (admin)
- [ ] Book By selecting your fevorite game feature
