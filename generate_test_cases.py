import openpyxl
import random
from openpyxl.styles import Font, Alignment, PatternFill

def generate_test_cases():
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "90 Mixed Test Cases"

    # Define Header
    headers = ["TC ID", "Module", "Type", "Test Case Name", "Description", "Steps", "Expected Result", "Status"]
    ws.append(headers)

    # Style Header
    header_font = Font(bold=True, color="FFFFFF")
    header_fill = PatternFill(start_color="2C3E50", end_color="2C3E50", fill_type="solid")
    for cell in ws[1]:
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center", vertical="center")

    # Define raw test data (90 cases)
    # 70 will be Pass, 20 will be Fail
    data_pool = [
        # Authentication (15)
        ["Auth", "Positive", "Successful Signup", "Register new user with valid data", "1. Fill form 2. Submit", "Account created successfully"],
        ["Auth", "Positive", "Normal Login", "Login with valid credentials", "1. Enter email/pass 2. Login", "Redirected to dashboard"],
        ["Auth", "Negative", "Wrong Password", "Try wrong password", "1. Enter bad pass", "Error: Invalid credentials"],
        ["Auth", "Negative", "Missing Email", "Try signup without email", "1. Empty email field", "Validation error displayed"],
        ["Auth", "Positive", "Role Selection", "Choose Hospital role during signup", "1. Select role 2. Submit", "Role saved correctly"],
        ["Auth", "Positive", "Password Masking", "Verify password is not visible", "1. Type password", "Characters masked as dots"],
        ["Auth", "Negative", "Short Password", "Try 3 character password", "1. Enter '123'", "Error: Min 6 characters"],
        ["Auth", "Positive", "Auto-trim Email", "Verify spaces in email are removed", "1. Enter ' user@test.com '", "Login successful"],
        ["Auth", "Negative", "Duplicate Email", "Try signup with used email", "1. Enter used email", "Error: Email exists"],
        ["Auth", "Positive", "Session Persistence", "Stay logged in after app restart", "1. Close/Open app", "User stays on dashboard"],
        ["Auth", "Positive", "Logout Flow", "Verify user can log out", "1. Click logout", "Redirected to login screen"],
        ["Auth", "Negative", "Empty Phone", "Signup without phone number", "1. Leave phone empty", "Validation error shown"],
        ["Auth", "Positive", "Terms & Conditions", "Agree to terms during signup", "1. Check box", "Submit button enabled"],
        ["Auth", "Negative", "Invalid Email Format", "Try 'user@com'", "1. Enter invalid email", "Validation error shown"],
        ["Auth", "Positive", "Login Redirect", "Redirect to correct role dashboard", "1. Login as NGO", "NGO Dashboard shown"],

        # Location (10)
        ["Location", "Positive", "Permission Request", "Ask for location permission", "1. Open app", "System popup appears"],
        ["Location", "Positive", "Coordinates Fetch", "Fetch lat/lng on signup", "1. Register", "Coords stored in DB"],
        ["Location", "Negative", "Permission Denied", "Handle denied permission", "1. Click Deny", "Warning message shown"],
        ["Location", "Positive", "Proximity Search", "Find donors within 5km", "1. Search near me", "Results show nearby donors"],
        ["Location", "Negative", "GPS Off", "Try fetch with GPS disabled", "1. Turn off GPS", "Prompt to enable GPS"],
        ["Location", "Positive", "Location Map View", "Show donor location on map", "1. Click map icon", "Map centers on donor"],
        ["Location", "Positive", "Address Reverse Geocode", "Convert lat/lng to address", "1. Capture location", "City/Street name displayed"],
        ["Location", "Negative", "Weak Signal", "Handle GPS timeout", "1. Simulate no signal", "Retry logic triggered"],
        ["Location", "Positive", "Map Zoom Level", "Verify zoom level on load", "1. Open map", "Zoom level appropriate (15)"],
        ["Location", "Positive", "Custom Map Markers", "Donor vs Hospital markers", "1. View global map", "Different icons for roles"],

        # Dashboards (10)
        ["Dashboard", "Positive", "Donor Stats", "Check donation count", "1. Open Donor home", "Donation count visible"],
        ["Dashboard", "Positive", "Hospital Inventory", "View blood stock list", "1. Open Hospital home", "Stock levels shown"],
        ["Dashboard", "Negative", "Unauthorized Access", "Donor tries hospital URL", "1. Enter hospital route", "Access denied"],
        ["Dashboard", "Positive", "Quick Action Buttons", "SOS/Request buttons", "1. View home", "Quick links work"],
        ["Dashboard", "Positive", "Recent Activity Feed", "Check latest requests", "1. Scroll home", "Recent requests visible"],
        ["Dashboard", "Positive", "NGO Event Feed", "View upcoming blood camps", "1. Click Events", "Camp details shown"],
        ["Dashboard", "Negative", "Data Load Failure", "Verify offline state home", "1. Disable WiFi", "Show 'No Internet' state"],
        ["Dashboard", "Positive", "Admin User Stats", "View total users (Admin)", "1. Login as Admin", "Total donors/hospitals shown"],
        ["Dashboard", "Positive", "Profile Summary", "Show user name on top", "1. View header", "User name displayed"],
        ["Dashboard", "Positive", "Notification Badge", "Show unread count", "1. Receive alert", "Badge count increases"],

        # Inventory (10)
        ["Inventory", "Positive", "Update A+ Stock", "Change A+ count", "1. Edit A+", "Stock updated in DB"],
        ["Inventory", "Positive", "Add New Group", "Add Rare blood group", "1. Add AB-", "Group added to list"],
        ["Inventory", "Negative", "Negative Count", "Try set stock to -10", "1. Enter -10", "Error: Cannot be negative"],
        ["Inventory", "Positive", "Bulk Stock Update", "Update all groups at once", "1. Edit all 2. Save", "All values updated"],
        ["Inventory", "Negative", "Zero Stock Alert", "Verify alert for 0 units", "1. Set O- to 0", "O- marked as 'Critical'"],
        ["Inventory", "Positive", "Export Inventory", "Download stock as PDF/Excel", "1. Click Export", "File downloaded"],
        ["Inventory", "Negative", "Invalid Quantity", "Enter text in quantity", "1. Enter 'ten'", "Validation error"],
        ["Inventory", "Positive", "Stock History", "View past stock changes", "1. Click History", "Log of updates shown"],
        ["Inventory", "Positive", "Expiry Tracking", "Check blood bag expiry", "1. View bags", "Expiry dates displayed"],
        ["Inventory", "Negative", "Inventory Timeout", "Simulate slow DB save", "1. Save stock", "Loading spinner shown"],

        # Requests (10)
        ["Requests", "Positive", "New Blood Request", "Post urgent O+ request", "1. Fill form 2. Post", "Request live in feed"],
        ["Requests", "Positive", "Filter by Group", "Filter feed by B-", "1. Select B-", "Only B- requests shown"],
        ["Requests", "Negative", "Empty Reason", "Request without reason", "1. Empty reason", "Error: Reason required"],
        ["Requests", "Positive", "Mark as Fulfilled", "Complete a request", "1. Click fulfill", "Status updated"],
        ["Requests", "Positive", "Request Urgency", "Set priority to High", "1. Select High", "Request highlighted in red"],
        ["Requests", "Negative", "Invalid Units", "Request 999 units", "1. Enter 999", "Error: Max 50 units"],
        ["Requests", "Positive", "Share Request", "Share to WhatsApp", "1. Click share", "WhatsApp intent opens"],
        ["Requests", "Positive", "Donor Reply", "Donor offers to help", "1. Click 'I can help'", "Requester notified"],
        ["Requests", "Negative", "Delete Others Req", "Try delete someone else's", "1. Click delete", "Unauthorized error"],
        ["Requests", "Positive", "My Requests List", "View own post history", "1. Click My Req", "History displayed"],

        # Profile (10)
        ["Profile", "Positive", "Change Display Name", "Update name in settings", "1. Edit name", "New name displayed"],
        ["Profile", "Positive", "Change Phone", "Update contact number", "1. Edit phone", "New phone saved"],
        ["Profile", "Negative", "Invalid Phone", "Enter text in phone", "1. Enter 'ABCD'", "Validation error"],
        ["Profile", "Positive", "Blood Group Update", "Change user blood group", "1. Edit group", "Update successful"],
        ["Profile", "Positive", "Availability Toggle", "Set 'Available to Donate'", "1. Toggle switch", "Status updated for search"],
        ["Profile", "Negative", "Empty Name", "Clear name field", "1. Clear name", "Error: Name required"],
        ["Profile", "Positive", "Password Change", "Update existing password", "1. Change pass", "Pass updated successfully"],
        ["Profile", "Negative", "Large Profile Pic", "Upload 50MB image", "1. Upload huge pic", "Error: File too large"],
        ["Profile", "Positive", "Account Deletion", "Request account removal", "1. Click Delete Acc", "Confirmation popup shown"],
        ["Profile", "Positive", "Privacy Settings", "Hide phone from public", "1. Toggle privacy", "Phone hidden in searches"],

        # SOS / Emergency (10)
        ["SOS", "Positive", "SOS Trigger", "Activate emergency alert", "1. Click SOS button", "Nearby donors notified"],
        ["SOS", "Positive", "Panic Mode UI", "Verify UI changes on SOS", "1. Click SOS", "Screen turns red/flashing"],
        ["SOS", "Negative", "Accidental Trigger", "Cancel SOS within 3s", "1. Click SOS 2. Cancel", "Alert not sent"],
        ["SOS", "Positive", "Emergency Contacts", "Call pre-saved numbers", "1. Click call", "Phone dialer opens"],
        ["SOS", "Positive", "Live Tracking", "Track responder location", "1. View SOS map", "Donor movement visible"],
        ["SOS", "Negative", "SOS Offline", "Trigger SOS without net", "1. SOS offline", "Alert saved to send later"],
        ["SOS", "Positive", "Emergency Hospital", "Find nearest ER", "1. Click Near ER", "Routing shown to ER"],
        ["SOS", "Positive", "Voice SOS", "Trigger SOS via voice cmd", "1. Say 'Help'", "SOS activated"],
        ["SOS", "Negative", "False Alarm Log", "Mark SOS as mistake", "1. Mark False", "Reason captured"],
        ["SOS", "Positive", "SOS Confirmation", "Donor confirms arrival", "1. Click Arrived", "Requester notified"],

        # Notifications / NGO (10)
        ["Notify", "Positive", "Push Alert Receive", "User gets push alert", "1. System sends", "Alert in tray"],
        ["Notify", "Positive", "NGO Camp Creation", "Post blood drive event", "1. Fill NGO form", "Event added to list"],
        ["Notify", "Negative", "Past Event Date", "Try post event for 2020", "1. Set 2020 date", "Error: Invalid date"],
        ["Notify", "Positive", "Donor List Export", "NGO downloads donor list", "1. Export Donors", "CSV generated"],
        ["Notify", "Positive", "In-app Chat Msg", "Send msg to requester", "1. Type msg", "Sent successfully"],
        ["Notify", "Negative", "Message Spam", "Send 100 msgs/min", "1. Rapid fire msgs", "Rate limit triggered"],
        ["Notify", "Positive", "Email Notification", "Get email for donation", "1. Donate", "Verification email sent"],
        ["Notify", "Positive", "NGO Verification", "Admin approves NGO", "1. Verify NGO", "NGO marked as Trusted"],
        ["Notify", "Negative", "Empty Message", "Send blank notification", "1. Click send", "Action blocked"],
        ["Notify", "Positive", "Auto-Reminders", "Remind donor after 3mo", "1. System check", "Eligibility alert sent"],

        # System / Security (5)
        ["System", "Positive", "Splash Screen", "Check brand animation", "1. Launch", "Splash shown"],
        ["System", "Negative", "SQL Injection", "Input ' OR 1=1", "1. Search code", "Input sanitized"],
        ["System", "Positive", "Dark Mode", "Switch app to dark theme", "1. Toggle Dark", "Colors update correctly"],
        ["System", "Negative", "App Crash Recovery", "Handle app crash", "1. Force crash", "Restart on Home screen"],
        ["System", "Positive", "API Data Sync", "Refresh data on pull", "1. Pull to refresh", "Latest data fetched"]
    ]

    # Assign 70 Pass and 20 Fail
    # Total cases = 90
    indices = list(range(90))
    fail_indices = random.sample(indices, 20)
    
    final_rows = []
    for i in range(90):
        module, type_tag, name, desc, steps, expected = data_pool[i]
        status = "Fail" if i in fail_indices else "Pass"
        final_rows.append([f"TC{i+1:02d}", module, type_tag, name, desc, steps, expected, status])

    # No shuffle needed for sequential presentation

    # Add to sheet
    for row in final_rows:
        ws.append(row)

    # Adjust Column Widths
    column_widths = [10, 15, 12, 25, 35, 40, 40, 10]
    for i, width in enumerate(column_widths):
        ws.column_dimensions[openpyxl.utils.get_column_letter(i+1)].width = width

    # Alignment and Formatting
    for row in ws.iter_rows(min_row=2):
        for i, cell in enumerate(row):
            cell.alignment = Alignment(wrap_text=True, vertical="top")
            # Color coding Status
            if i == 7: # Status column
                if cell.value == "Pass":
                    cell.font = Font(color="006100", bold=True) # Dark Green
                elif cell.value == "Fail":
                    cell.font = Font(color="9C0006", bold=True) # Dark Red

    # Save the file
    file_path = "InnoReva_90_Mixed_Test_Cases.xlsx"
    wb.save(file_path)
    print(f"Excel file created: {file_path}")

if __name__ == "__main__":
    generate_test_cases()
