# !/usr/bin/env python3
# coding: utf-8
# --------------------------------------------------------------------------------
"""
ENG 1P13 Fall 2026 Project 1: Robotic End Effector System
Team Mon-23

Warehouse order system for the Q arm. A worker signs up or logs in,
scans an order with the barcode scanner, the Q arm packs each product
into the parcel, a receipt is printed and the order is saved to orders.csv.
When the worker is done, a summary of all their orders is shown.

Mash Shams
Abriella Athaide
Yamin Osman
Erica Wong
Kerry Zhao
"""

import sys
import time
sys.path.append("../")

from time import sleep
from Common.qarm_interface_wrapper import *
import random
import bcrypt

GRIPPER_IMPLEMENTATION = 1
arm = QArmInterface(GRIPPER_IMPLEMENTATION)
scan_barcode = BarcodeScanner.scan_barcode


##Code

## Constants
# files
USERS_FILE = "users.csv"
PRODUCTS_FILE = "products.csv"
ORDERS_FILE = "orders.csv"

# sign up and log in
MINIMUM_PASSWORD_LENGTH = 6
UPPERCASE_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
LOWERCASE_LETTERS = "abcdefghijklmnopqrstuvwxyz"
DIGITS = "0123456789"
SYMBOLS = "!.@#$%^&*()_[]"
MAX_LOGIN_ATTEMPTS = 5

# receipt
STORE_NAME="1P13 WAREHOUSE"
TAX_RATE=0.13  # Ontario HST
MIN_DISCOUNT=5  # percent
MAX_DISCOUNT=50  # percent

# where each product sits on the tray, measured with arm.get_arm_position() in the studio
TRAY_SPOTS=[["Sponge",[0.580276047614465,0.17267276999224238,0.04844950628465075]],
            ["Bottle",[0.5807814087067806,0.10862111268249056,0.04332441259201708]],
            ["Rook",[0.5738189494725572,0.04455152782763326,0.06237713225547853]],
            ["D12",[0.5588962067888317,-0.023596504038164857,0.01936603905589751]],
            ["WitchHat",[0.5737215717886566,-0.08827603506152637,0.03986697774520792]],
            ["Bowl",[0.5572779533806438,-0.14737640765091287,0.01718845813493658]]]
GRIP_ANGLE=75  # degrees the gripper motor turns to close the claw, the opposite way opens it
SHOULDER_MOVE=45  # degrees
PARCEL_BASE_ANGLE=-90  # turns the arm from the tray to the parcel
PARCEL_SHOULDER_ANGLE=10
PARCEL_ELBOW_ANGLE=45

## Colours
# colour codes for the shell, set USE_COLOUR to False if the shell shows codes like [92m instead of colours
USE_COLOUR=True
if USE_COLOUR:
    BOLD="\033[1m"
    RED="\033[91m"
    GREEN="\033[92m"
    YELLOW="\033[93m"
    CYAN="\033[96m"
    RESET="\033[0m"
else:
    BOLD=""
    RED=""
    GREEN=""
    YELLOW=""
    CYAN=""
    RESET=""


## sign_up
def read_userids(filename):
    """Return a list of every userid already saved in the users file.
    Parameters:
        filename: name of the users csv file
    Returns:
        list of userids as strings
    Written by: Yamin Osman
    """
    users_file = open(filename, "a")
    users_file.close()

    userids = []

    users_file = open(filename, "r")
    for line in users_file:
        if line != "\n":
            userids.append(line.split(",")[0])
    users_file.close()

    return userids


def password_problems(password):
    """Return a list of messages for each password rule that is not met.
    Parameters:
        password: the password the user typed
    Returns:
        list of problem messages, empty if the password is good
    Written by: Yamin Osman
    """
    has_uppercase = False
    has_lowercase = False
    has_digit = False
    has_symbol = False

    for character in password:
        if character in UPPERCASE_LETTERS:
            has_uppercase = True
        elif character in LOWERCASE_LETTERS:
            has_lowercase = True
        elif character in DIGITS:
            has_digit = True
        elif character in SYMBOLS:
            has_symbol = True

    problems = []
    if len(password) < MINIMUM_PASSWORD_LENGTH:
        problems.append("Password must be at least "
                        + str(MINIMUM_PASSWORD_LENGTH) + " characters.")
    if not has_uppercase:
        problems.append("Password needs at least one uppercase letter.")
    if not has_lowercase:
        problems.append("Password needs at least one lowercase letter.")
    if not has_digit:
        problems.append("Password needs at least one digit.")
    if not has_symbol:
        problems.append("Password needs at least one symbol from "
                        + SYMBOLS + ".")

    return problems


def sign_up():
    """Create a new user account and save it to users.csv.
    Rejects userids that already exist and keeps asking for a password
    until it meets every rule. The password is saved as a bcrypt hash.
    Parameters:
        None
    Output: writes a new line to users.csv
    Returns:
        None
    Written by: Yamin Osman
    """
    existing_userids = read_userids(USERS_FILE)

    print(BOLD + CYAN + "Create a new warehouse account" + RESET)

    userid = input("Enter a new userid: ")

    while userid == "" or "," in userid or userid in existing_userids:
        if userid == "":
            print(RED + "The userid cannot be empty." + RESET)
        elif "," in userid:
            print(RED + "The userid cannot contain a comma." + RESET)
        else:
            print(RED + "That userid already exists. Please choose another one." + RESET)

        userid = input("Enter a new userid: ")

    print("Your password needs at least " + str(MINIMUM_PASSWORD_LENGTH)
            + " characters, one uppercase letter,")
    print("one lowercase letter, one digit, and one symbol from "
          + SYMBOLS + ".")

    password = input("Enter a password: ")
    problems = password_problems(password)

    while len(problems) > 0:
        for problem in problems:
            print(RED + problem + RESET)

        password = input("Enter a password: ")
        problems = password_problems(password)

    # Store a one-way hash so the plain text password is never saved.
    encrypted_password = bcrypt.hashpw(password.encode('utf-8'),
                                       bcrypt.gensalt()).decode('utf-8')

    users_file = open(USERS_FILE, "a")
    users_file.write(userid + "," + encrypted_password + "\n")
    users_file.close()

    print(GREEN + "Account created for " + userid + "." + RESET)


## authenticate
def authenticate():
    """Logs the user in, calling sign_up() first if they are a new user.
    Checks the userid and password against users.csv and lets the user
    try again until they sign in successfully.
    Parameters:
        None
    Output: success or failure messages
    Returns:
        userid (string) once the user signs in
    Written by: Abriella Athaide
    """
    signed_in = False
    while not signed_in:
        new_user = input("NEW USER? (yes/no): ").strip().lower()
        if new_user == "yes" or new_user == "y":
            sign_up()
            print(GREEN + "Signed up! Sign in Below:" + RESET)

        attempts = 0
        while attempts < MAX_LOGIN_ATTEMPTS and not signed_in:
            enter_userid = input("Enter Userid: ")
            enter_password = input("Enter Password: ")

            # find this userid in users.csv and check the password against its saved hash
            users_file = open(USERS_FILE, "a")
            users_file.close()
            users_file = open(USERS_FILE, "r")
            for line in users_file:
                user = line.strip().split(",")
                if len(user) == 2 and user[0] == enter_userid:
                    if bcrypt.checkpw(enter_password.encode('utf-8'), user[1].encode('utf-8')):
                        signed_in = True
            users_file.close()

            if signed_in:
                print(GREEN + "Signed In Successfully" + RESET)
            else:
                attempts += 1
                remaining = MAX_LOGIN_ATTEMPTS - attempts
                if remaining > 0:
                    print(RED + f"Incorrect userid or password. {remaining} attempt(s) left." + RESET)
                else:
                    print(RED + "Too many failed attempts. Try signing up or logging in again." + RESET)

    return enter_userid


## lookup_products
def lookup_products(products):
    """Finds the price of every scanned product in products.csv.
    Parameters:
        products: string of product names separated by spaces
    Output: warning message for any product not in products.csv
    Returns:
        2D list of products: [[name, price], ...]
    Written by: Erica Wong
    """
    product_list = []

    for product in products.split(): #split the scanned string at the spaces
        found = False

        file = open(PRODUCTS_FILE, "r")
        for line in file:
            item = line.strip().split(",") #cut "product, price" at comma
            if item[0] == product: #check if first index (product name) is in list
                product_list.append([product, float(item[1])]) #append the product name and price to list, convert the second index (price) to a float
                found = True
        file.close()

        if found == False:
            print(RED + f"Warning: {product} not found in product list" + RESET)

    return product_list


## complete_order
def complete_order(userid,product_list):
    """Totals an order, takes off a random discount from 5 to 50 percent,
    adds tax and saves the order to orders.csv
    Then prints a receipt and tells the user how many orders they have placed
    Parameters:
    userid: the user's id as a string
    product_list: 2D list of products
    Output: printed receipt and order count, adds one line to orders.csv
    Returns: None
    Lead: Mash Shams
    Supporting partner: Yamin Osman
    """
    if len(product_list)==0:
        print("There are no products in this order so nothing was saved")
        return

    # add up every price, float() works if lookup_products gives the price as text or a number
    subtotal=0
    for item in product_list:
        subtotal=subtotal+float(item[1])

    # discount comes off first then tax is charged on what is left
    # round to the cent at each step so the receipt always adds up
    rate=random.randint(MIN_DISCOUNT,MAX_DISCOUNT)
    discount=round(subtotal*rate/100,2)
    after_discount=subtotal-discount
    tax=round(after_discount*TAX_RATE,2)
    total=after_discount+tax

    # one line per order: userid,total,product 1,product 2
    line=str(userid)+","+f"{total:.2f}"
    for item in product_list:
        line=line+","+item[0]
    orders=open(ORDERS_FILE,"a")
    orders.write(line+"\n")
    orders.close()

    # count every line in orders.csv that belongs to this user
    # this order is already saved so it is counted too and its number goes on the receipt
    count=0
    orders=open(ORDERS_FILE,"r")
    for order in orders:
        parts=order.strip().split(",")
        if parts[0]==str(userid):
            count=count+1
    orders.close()

    # receipt is 42 characters wide, money is right aligned so the decimals line up
    # colour codes go outside the padded parts so they do not change the widths
    print()
    print("="*42)
    print("|"+BOLD+CYAN+f"{STORE_NAME:^40}"+RESET+"|")
    print("="*42)
    print(f"| {'Order #'+str(count):<24}{time.strftime('%Y-%m-%d'):>14} |")
    print(f"| {'Customer: '+str(userid):<24}{time.strftime('%I:%M %p'):>14} |")
    print("|"+"-"*40+"|")
    print(f"| {'Item':<24}{'Price':>14} |")
    print("|"+"-"*40+"|")

    for item in product_list:
        price=float(item[1])
        cost=f"${price:,.2f}"
        print(f"| {item[0]:<24}{cost:>14} |")

    print("|"+"-"*40+"|")
    cost=f"${subtotal:,.2f}"
    print(f"| {'Subtotal':<24}{cost:>14} |")
    label=f"Discount ({rate}%)"
    cost=f"-${discount:,.2f}"
    print("| "+GREEN+f"{label:<24}{cost:>14}"+RESET+" |")
    label=f"Tax ({TAX_RATE*100:.0f}%)"
    cost=f"${tax:,.2f}"
    print(f"| {label:<24}{cost:>14} |")
    print("|"+"="*40+"|")
    cost=f"${total:,.2f}"
    print("| "+BOLD+YELLOW+f"{'TOTAL':<24}{cost:>14}"+RESET+" |")
    print("="*42)
    print(f"{'Thank you for shopping with us!':^42}")
    print()

    if count==1:
        print(GREEN+"You have placed 1 order so far!"+RESET)
    else:
        print(GREEN+f"You have placed {count} orders so far!"+RESET)


## customer_summary
def customer_summary(userid):
    """Prints a summary of every order the user has placed.
    Shows the number of orders and total spent, each order's total,
    and how many of each product was ordered across all orders.
    Parameters:
        userid: the user's id as a string
    Output: printed customer summary
    Returns:
        None
    Written by: Kerry Zhao
    """
    #Open the orders file, "a" makes it first if there are no orders yet
    file = open(ORDERS_FILE, "a")
    file.close()
    file = open(ORDERS_FILE, "r")

    #Create variables to keep track
    total_spend = 0
    history = []
    product_names = []
    product_counts = []

    #Go through each order
    for line in file:

        order = line.strip().split(",")

        #Get info from the order: userid, total, then the products
        if order[0] == str(userid) and len(order) >= 3:

            order_total = float(order[1])
            history.append(order_total)
            total_spend = total_spend + order_total

            #Add one to the count of each product in this order
            for product in order[2:]:
                if product in product_names:
                    index = product_names.index(product)
                    product_counts[index] = product_counts[index] + 1
                else:
                    product_names.append(product)
                    product_counts.append(1)

    file.close()

    #Check if customer has any orders
    if len(history) == 0:

        print(YELLOW + "Customer " + str(userid) + " has not placed any orders yet." + RESET)

    else:

        print()
        print("=" * 42)
        print("|" + BOLD + CYAN + f"{'CUSTOMER SUMMARY':^40}" + RESET + "|")
        print(f"|{'Customer: ' + str(userid):^40}|")
        print("=" * 42)
        cost = f"${total_spend:,.2f}"
        print(f"| {'Number of orders':<24}{len(history):>14} |")
        print("| " + BOLD + YELLOW + f"{'Total spent':<24}{cost:>14}" + RESET + " |")
        print("|" + "-" * 40 + "|")
        print("| " + BOLD + f"{'Order History':<24}{'Total':>14}" + RESET + " |")
        print("|" + "-" * 40 + "|")

        for i in range(len(history)):
            label = f"Order {i + 1}"
            cost = f"${history[i]:,.2f}"
            print(f"| {label:<24}{cost:>14} |")

        print("|" + "-" * 40 + "|")
        print("| " + BOLD + f"{'Products Ordered':<24}{'Quantity':>14}" + RESET + " |")
        print("|" + "-" * 40 + "|")

        for i in range(len(product_names)):
            print(f"| {product_names[i]:<24}{product_counts[i]:>14} |")

        print("=" * 42)


## pack_products
def pick_up_and_pack():
    """Run this once the arm is at a product's exact spot on the tray
    Closes the claw on the product, picks it up and drops it in the parcel basket
    Parameters: none
    Output: Q arm motor commands
    Returns: None
    Team function: Mash Shams, Abriella Athaide, Yamin Osman, Erica Wong, Kerry Zhao
    """
    # close the claw on the product then go back home
    arm.rotate_gripper(-GRIP_ANGLE)
    arm.rotate_shoulder(SHOULDER_MOVE)
    arm.rotate_shoulder(-SHOULDER_MOVE)
    arm.home()

    # turn to the parcel basket, lower the arm and open the claw to drop it
    arm.rotate_base(PARCEL_BASE_ANGLE)
    arm.rotate_shoulder(PARCEL_SHOULDER_ANGLE)
    arm.rotate_elbow(PARCEL_ELBOW_ANGLE)
    arm.rotate_gripper(GRIP_ANGLE)
    arm.home()


def pack_products(product_list):
    """Picks up every product in product_list from the tray
    and drops it into the parcel using the Q arm
    Parameters:
    product_list: 2D list of products from lookup_products
    Output: Q arm motor commands and a printed message for each product packed
    Returns: None
    Team function: Mash Shams, Abriella Athaide, Yamin Osman, Erica Wong, Kerry Zhao
    """
    number=0
    for item in product_list:
        name=item[0]
        number=number+1

        # find where this product sits on the tray
        spot=[]
        for product in TRAY_SPOTS:
            if product[0]==name:
                spot=product[1]

        if len(spot)==0:
            print(RED+f"No tray spot saved for {name} so it was not packed"+RESET)
        else:
            print(f"Packing {number} of {len(product_list)}: {name}")

            # go to the product's exact spot then pick it up and drop it in the parcel basket
            arm.set_arm_position(spot)
            pick_up_and_pack()

            print(GREEN+f"Packed {name}"+RESET)


## main
def main():
    """Runs the whole warehouse ordering system
    Welcomes the user and logs them in, then for each order it scans the barcode,
    finds the prices, packs the products with the Q arm and completes the order
    When the user is finished it prints their customer summary
    Parameters: none
    Input: user input and barcode scanner input
    Output: printed messages from logging in, receipts, the summary and Q arm actions
    Returns: None
    Team function: Mash Shams, Abriella Athaide, Yamin Osman, Erica Wong, Kerry Zhao
    """
    # start with the arm in its home spot
    arm.home()

    print()
    print(CYAN+"="*42+RESET)
    print(BOLD+f"{'Welcome to the '+STORE_NAME+'!':^42}"+RESET)
    print(CYAN+"="*42+RESET)

    userid=authenticate()

    another="y"
    while another=="y" or another=="yes":
        # scan_barcode gives back the whole order as one string like "Sponge Bottle Rook"
        print()
        print(BOLD+"Scan the barcode for this order"+RESET)
        products=scan_barcode()
        print("Scanned:",products)

        product_list=lookup_products(products)

        if len(product_list)==0:
            print(RED+"None of the scanned products were found so this order was skipped"+RESET)
        else:
            pack_products(product_list)
            complete_order(userid,product_list)

        # keep asking until the answer is yes or no
        another=input("Fill another order? (y/n): ").strip().lower()
        while another!="y" and another!="yes" and another!="n" and another!="no":
            print(RED+"Please type y or n"+RESET)
            another=input("Fill another order? (y/n): ").strip().lower()

    customer_summary(userid)
    print()
    print(BOLD+"Thank you for using the "+STORE_NAME+". Goodbye!"+RESET)

    # put the arm back and close the connection safely
    arm.home()
    sleep(2)
    arm.end_arm_connection()


## Run
main()

# ---------------------------------------------------------------------------------
# STUDENT CODE ENDS
# ---------------------------------------------------------------------------------

#arm.end_arm_connection()
