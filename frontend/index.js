const postsContainer = document.querySelector(".posts-container");
const createPostContainer = document.querySelector(".create-post-container");
const postContainer = document.querySelector(".post-container");
const contentWrapper = document.querySelector(".content-wrapper");
const registerContainer = document.querySelector(".register-container");
const signinContainer = document.querySelector(".signin");
const signupNav = document.querySelector(".signup-nav");
const logoutNav = document.querySelector(".logout-nav");
const onlineUsers = document.querySelector(".online-users");
const offlineUsers = document.querySelector(".offline-users");
const commentsContainer = document.querySelector(".comments-container");
const topPanel = document.querySelector(".top-panel");
const newPostNotif = document.querySelector(".new-post-notif-wrapper");
const msgNotif = document.querySelector(".msg-notification");
var msg = document.querySelector(".chat-input");
var log = document.querySelector(".chat");
const headerChat = document.querySelector(".chat-username-wrapper");

let counter = 0;
var unread = [];

var conn;
var currId = 0;
var currUsername = "";
var currPost = 0;

var allPosts = [];
var filteredPosts = [];

var allUsers = [];
var online = [];

var currComments = [];

async function checkSession() {
    try {
        const response = await postCredentials("/session"); // Assurez-vous que l'URL est correcte
        // const data = await response.json();

        // Vérifiez si la réponse contient les informations de session attendues
        if (response?.msg) {
            console.log("Session valide");
            // Vous pouvez également stocker les informations de session dans une variable globale si nécessaire
            return { isValid: true, sessionData: response };
        } else {
            console.log("Session cookie not found or expired");
            // Gérez l'absence de session cookie ici, par exemple, redirigez l'utilisateur vers la page de connexion
            // window.location.href = "/login"; // Redirection vers la page de connexion
            return { isValid: false, sessionData: null };
        }
    } catch (error) {
        console.error("Error checking session:", error);
        // Gérez les erreurs éventuelles ici
        // return null;
        return { isValid: false, sessionData: null };
    }
}

//POST fetch function
async function postData(url = "", data = {}) {
    const sessionInfo = await checkSession();
    console.log(sessionInfo);
    if (sessionInfo.isValid) {
        const response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(data),
        });
        console.log("posted");

        return response.json();
    } else {
        signinContainer.style.display = "block";
        signupNav.style.display = "flex";
        contentWrapper.style.display = "none";
        logoutNav.style.display = "none";
    }
}

async function postCredentials(url = "", data = {}) {
    const response = await fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
    });
    console.log("posted");

    return response.json();
}

//GET fetch function
async function getData(url = "") {
    const sessionInfo = await checkSession();
    if (sessionInfo.isValid) {
        console.log("getting", url);
        const response = await fetch(url, {
            method: "GET",
        });

        return response.json();
    } else {
        signinContainer.style.display = "block";
        signupNav.style.display = "flex";
        contentWrapper.style.display = "none";
        logoutNav.style.display = "none";
    }
}

async function getPosts() {
    await getData("/post")
        .then((value) => {
            allPosts = value;
        })
        .catch((err) => {
            console.log(err);
        });
}

async function getUsers() {
    await getData("/user")
        .then((value) => {
            allUsers = value;
        })
        .catch((err) => {
            console.log(err);
        });
}

async function getComments(post_id) {
    await getData("/comment?param=post_id&data=" + post_id)
        .then((value) => {
            currComments = value;
        })
        .catch((err) => {
            console.log(err);
        });
}

async function updateUsers() {
    await getData("/chat?user_id=" + currId)
        .then((value) => {
            var newUsers = [];

            if (value.user_ids != null) {
                newUsers = value.user_ids.map((i) => {
                    return allUsers.filter((u) => u && u.id == i)[0];
                });
            }

            let otherUsers = allUsers.filter((x) => !newUsers.includes(x));

            allUsers = newUsers.concat(otherUsers);

            createUsers(allUsers, conn);
        })
        .catch((err) => {
            console.log(err);
        });
}

async function updateUI() {
    // Mettre à jour les messages
    await getPosts();
    createPosts(allPosts);

    // Mettre à jour les utilisateurs
    await getUsers();
    updateUsers();
}

function startWS() {
    if (window["WebSocket"]) {
        conn = new WebSocket("ws://" + document.location.host + "/ws");

        conn.onopen = function () {
            console.log("WebSocket connection is open");
            createUsers(allUsers, conn);
        };

        conn.onclose = function (evt) {
            // Handle WebSocket connection close
            console.log("WebSocket connection is closed");
        };

        conn.onmessage = function (evt) {
            var data = JSON.parse(evt.data);
            console.log("jsondata ", data);

            if (data.msg_type === "msg") {
                // Handle message logs
                var senderContainer = document.createElement("div");
                senderContainer.className =
                    data.sender_id == currId
                        ? "sender-container"
                        : "receiver-container";
                var sender = document.createElement("div");
                sender.className =
                    data.sender_id == currId ? "sender" : "receiver";
                sender.innerText = data.content;
                var date = document.createElement("div");
                date.className = "chat-time";
                date.innerText = data.date.slice(0, -3);
                let chatId = document.getElementById(`chat-${data.sender_id}`);
                console.log(chatId);
                // console.log("chat-" + receiver_id);
                // let chatIdOnIndex = document.getElementById(`chathead-${data.receiver_id}`);
                // console.log("chat-username-wrapper on Index:", chatIdOnIndex);

                if (chatId) {
                    appendLog(senderContainer, sender, date);
                } else {
                    let alertElement = document.querySelector(".alert");
                    console.log(alertElement);
                    // Ajoute les classes nécessaires pour afficher l'alerte
                    alertElement.classList.add("show");
                    alertElement.classList.remove("hide");
                    alertElement.classList.add("showAlert");

                    // Ferme l'alerte après 5 secondes
                    setTimeout(function () {
                        alertElement.classList.remove("show");
                        alertElement.classList.add("hide");
                    }, 5000);
                }

                // Call CreateMessages to append the new message to the chatbox
                //CreateMessages(data, currId);

                if (data.sender_id == currId) {
                    return;
                }

                let unreadMsgs = unread.filter((u) => {
                    id = data.sender_id;
                    return u[0] == id;
                });

                if (
                    document.querySelector(".chat-wrapper").style.display ==
                    "none"
                ) {
                    if (unreadMsgs.length == 0) {
                        unread.push([data.sender_id, 1]);
                    } else {
                        unreadMsgs[0][1] += 1;
                    }
                }

                updateUsers();
            } else if (data.msg_type === "online") {
                // Handle online status updates
                online = data.user_ids;
                getUsers().then(function () {
                    updateUsers();
                });
            } else if (data.msg_type === "post") {
                // Handle post notifications
                newPostNotif.style.display = "flex";
            } else if (data.msg_type === "") {
                let chatId = document.getElementById(`chathead-${data.sender_id}`);
                console.log("chathead :", chatId);
                console.log(data.sender_id)
                // Handle typing status updates
                if (data.is_typing && chatId && currId === data.receiver_id) {
                    console.log("User " + data.sender_id + " started typing");
                    const typingIndicator = document.querySelector(".typing-indicator");
                    typingIndicator.setAttribute("id", "indicator-"+data.sender_id);
                    console.log("typingIndicator", typingIndicator);
                    typingIndicator.style.display =
                        "block";
                    document.querySelector("#typing-text").textContent =
                        "is typing";
                    let typingInterval = 2000;
                    animateDots(typingInterval);
                } else {
                    const typingIndicator = document.querySelector(".typing-indicator");    
                    console.log("User " + data.sender_id + " stopped typing");
                    typingIndicator.style.display =
                        "none";
                }
            }
        };
    } else {
        var item = document.createElement("div");
        item.innerHTML = "<b>Your browser does not support WebSockets.</b>";
        appendLog(item);
    }
}

window.addEventListener("DOMContentLoaded", async function () {
    await getPosts();
    await getUsers();
    console.log(getUsers());
    document.querySelector(".chat-wrapper").style.display = "none";

    let sess;
    // try {
    //     sess = await postCredentials("/session");
    //     console.log("session valide");
    // } catch (error) {
    //     // Handle the absence of session cookie here
    //     // For example, you can redirect the user to the login page or display a message
    //     console.log("Session cookie not found or expired");
    //     return;
    // }
    sess = await checkSession();
    console.log("sess", sess.sessionData);
    // console.log(sess);

    let vals = sess.sessionData.msg.split("|");
    currId = parseInt(vals[0]);
    currUsername = vals[1];

    signinContainer.style.display = "none";
    signupNav.style.display = "none";
    contentWrapper.style.display = "flex";
    logoutNav.style.display = "flex";

    document.querySelector(".profile").innerText = currUsername;
    startWS();

    createPosts(allPosts);
    updateUsers();
});

function createPost(postdata) {
    document.querySelector("#title").innerHTML = postdata.title;
    document.querySelector("#username").innerHTML = allUsers.filter((u) => {
        return u.id == postdata.user_id;
    })[0].username;
    document.querySelector("#date").innerHTML = postdata.date.slice(0, -3);
    document.querySelector(".category").innerHTML = postdata.category;
    document.querySelector(".full-content").innerHTML = postdata.content;
    document.getElementById("post-likes").innerHTML = postdata.likes;
    document.getElementById("post-dislikes").innerHTML = postdata.dislikes;
}

function createComments(commentsdata) {
    commentsContainer.innerHTML = "";
    if (commentsdata == null) {
        return;
    }

    commentsdata.map(({ id, post_id, user_id, content, date }) => {
        var commentWrapper = document.createElement("div");
        commentWrapper.className = "comment-wrapper";
        commentsContainer.appendChild(commentWrapper);
        var userImg = document.createElement("img");
        userImg.src = "./frontend/assets/profile7.svg";
        commentWrapper.appendChild(userImg);
        var comment = document.createElement("div");
        comment.className = "comment";
        commentWrapper.appendChild(comment);
        var commentUserWrapper = document.createElement("div");
        commentUserWrapper.className = "comment-user-wrapper";
        comment.appendChild(commentUserWrapper);
        var commentUsername = document.createElement("div");
        commentUsername.className = "comment-username";
        commentUsername.innerText = allUsers.filter((u) => {
            return u.id == user_id;
        })[0].username;
        commentUserWrapper.appendChild(commentUsername);
        var commentDate = document.createElement("div");
        commentDate.className = "comment-date";
        commentDate.innerHTML = date.slice(0, -3);
        commentUserWrapper.appendChild(commentDate);
        var commentSpan = document.createElement("div");
        commentSpan.innerHTML = content;
        comment.appendChild(commentSpan);
    });
}

function createPosts(postdata) {
    postsContainer.innerHTML = "";

    if (postdata == null) {
        return;
    }

    postdata.map(
        async ({
            id,
            user_id,
            category,
            title,
            content,
            date,
            likes,
            dislikes,
        }) => {
            await getComments(id);

            var post = document.createElement("div");
            post.className = "post";
            post.setAttribute("id", id);
            postsContainer.appendChild(post);
            var posttitle = document.createElement("div");
            posttitle.className = "title";
            posttitle.innerText = title;
            var author = document.createElement("div");
            author.className = "author";
            post.append(author);
            post.appendChild(posttitle);
            var img = document.createElement("img");
            img.src = "./frontend/assets/profile7.svg";
            author.appendChild(img);
            var user = document.createElement("div");
            user.className = "post-username";
            user.innerHTML = allUsers.filter((u) => {
                return u.id == user_id;
            })[0].username;
            author.appendChild(user);
            var postdate = document.createElement("div");
            postdate.className = "date";
            postdate.innerText = date.slice(0, -3);
            author.appendChild(postdate);
            var postcontent = document.createElement("div");
            postcontent.className = "post-body";
            postcontent.innerText = content;
            post.append(postcontent);
            var commentsWrapper = document.createElement("div");
            commentsWrapper.className = "comments-wrapper";
            post.appendChild(commentsWrapper);
            var likesDislikesWrapper = document.createElement("div");
            likesDislikesWrapper.className = "likes-dislikes-wrapper";
            commentsWrapper.appendChild(likesDislikesWrapper);
            var likesWrapper = document.createElement("div");
            likesWrapper.className = "likes-wrapper";
            likesDislikesWrapper.appendChild(likesWrapper);
            var likesImg = document.createElement("img");
            likesImg.src = "./frontend/assets/like3.svg";
            likesWrapper.appendChild(likesImg);
            var postlikes = document.createElement("div");
            postlikes.className = "likes";
            postlikes.innerText = likes;
            likesWrapper.appendChild(postlikes);
            var dislikesWrapper = document.createElement("div");
            dislikesWrapper.className = "likes-wrapper dislike";
            likesDislikesWrapper.appendChild(dislikesWrapper);
            var dislikesImg = document.createElement("img");
            dislikesImg.src = "./frontend/assets/dislike4.svg";
            dislikesWrapper.appendChild(dislikesImg);
            var postdislikes = document.createElement("div");
            postdislikes.className = "dislike";
            postdislikes.innerText = dislikes;
            dislikesWrapper.appendChild(postdislikes);
            var comments = document.createElement("div");
            comments.className = "comments";
            commentsWrapper.appendChild(comments);
            var commentsImg = document.createElement("img");
            commentsImg.src = "./frontend/assets/comment.svg";
            comments.appendChild(commentsImg);
            var comment = document.createElement("div");
            comment.className = "comment";
            comment.innerText =
                currComments === null ? "0" : currComments.length;
            comments.appendChild(comment);

            post.addEventListener("click", async function (e) {
                currPost = parseInt(post.getAttribute("id"));

                await getComments(currPost);

                createPost(
                    allPosts.filter((p) => {
                        return p.id == currPost;
                    })[0]
                );
                createComments(currComments);
                document.getElementById("post-comments").innerHTML =
                    currComments === null
                        ? "0 Comments"
                        : currComments.length + " Comments";

                postsContainer.style.display = "none";
                postContainer.style.display = "flex";
                topPanel.style.display = "none";
            });
        }
    );
}
var firstId = 512;

function createUsers(userdata, conn) {
    onlineUsers.innerHTML = "";
    offlineUsers.innerHTML = "";

    if (userdata == null) {
        return;
    }

    userdata.map(({ id, username }) => {
        if (id == currId) {
            return;
        }

        var user = document.createElement("div");
        user.className = "user";
        user.setAttribute("id", "id" + id);

        onlineUsers.appendChild(user);
        offlineUsers.appendChild(user);

        if (online.includes(id)) {
            // onlineUsers.appendChild(user);
            user.className += " online";
            // offlineUsers.style.color = "#27ae60";
        } else {
            // offlineUsers.appendChild(user);
        }

        let containerUser = document.createElement("div");
        containerUser.className = "container-user";
        user.appendChild(containerUser);

        var userImg = document.createElement("img");
        userImg.src = "./frontend/assets/profile4.svg";
        containerUser.appendChild(userImg);
        var chatusername = document.createElement("p");
        chatusername.setAttribute("id", "chatusername-p");
        chatusername.innerText = username;
        containerUser.appendChild(chatusername);
        var msgNotification = document.createElement("div");
        msgNotification.className = "msg-notification";
        // msgNotification.innerText = 1;
        user.appendChild(msgNotification);
        // const chatusernamep = document.getElementById("chatusername-p");
        // if (online.includes(id)) {
        //     chatusernamep.style.color = "#27ae60";
        // }

        let unreadMsgs = unread.filter((u) => {
            return u[0] == id;
        });

        if (unreadMsgs.length != 0 && unreadMsgs[0][1] != 0) {
            const msgNotif = document
                .getElementById("id" + id)
                .querySelector(".msg-notification");
            msgNotif.style.opacity = "1";
            msgNotif.innerText = unreadMsgs[0][1];

            let alertElement = document.querySelector(".alert");

            // Ajoute les classes nécessaires pour afficher l'alerte
            alertElement.classList.add("show");
            alertElement.classList.remove("hide");
            alertElement.classList.add("showAlert");

            // Ferme l'alerte après 5 secondes
            setTimeout(function () {
                alertElement.classList.remove("show");
                alertElement.classList.add("hide");
            }, 5000);

            document.getElementById("id" + id).style.fontWeight = "900";
        }

        user.addEventListener("click", function (e) {
            resetScroll();
            console.log("user clicked on a profifle with the id of:", id);
            if (typeof conn === "undefined") {
                // Handle the case when the WebSocket connection is not yet established
                console.log("WebSocket connection is not ready");
                return;
            }

            let resp = getData(
                "/message?receiver=" + id + "&firstId=" + firstId
            ); // Get the message logs from the database for the receiver ID
            resp.then((value) => {
                let ridStr = user.getAttribute("id");
                console.log("ridstr:", ridStr);
                const regex = /id/i;
                const rid = parseInt(ridStr.replace(regex, ""));
                console.log("Opened chat with receiver ID:", rid);
                log.setAttribute("id", "chat-" + id);
                headerChat.setAttribute("id", "chathead-" + id);
                if (value && value.length > 0) {
                    const lastIndex = value.length - 1;
                    firstId = value[lastIndex].id;
                    lastFetchedId = firstId;
                    console.log("createUser firstId", firstId);
                }
                counter = 0;
                document
                    .getElementById("id" + id)
                    .querySelector(".msg-notification").style.opacity = "0";
                OpenChat(rid, conn, value, currId, firstId); // Open chat window with the receiver ID and send the message logs

                console.log("first fetch Message logs:", value);
            }).catch();
        });
    });
}

function appendLog(container, msg, date) {
    var doScroll = log.scrollTop > log.scrollHeight - log.clientHeight - 1;
    log.appendChild(container);
    container.append(msg);
    msg.append(date);

    if (doScroll) {
        // Scroll to the bottom if scrolled near the bottom
        log.scrollTop = log.scrollHeight - log.clientHeight;
    }
}

document.getElementById("categories").onchange = function () {
    let val = document.getElementById("categories").value;

    if (val == "all") {
        createPosts(allPosts);
        return;
    }

    filteredPosts = allPosts.filter((i) => {
        console.log(i.category);
        return i.category == val;
    });
    console.log(filteredPosts);
    createPosts(filteredPosts);
};

document.getElementById("like-btn").addEventListener("click", () => {
    let resp = postData("/like?post_id=" + currPost + "&col=likes");
    resp.then((value) => {
        let vals = value.msg.split("|");
        document.getElementById("post-likes").innerHTML = parseInt(vals[0]);
        document.getElementById("post-dislikes").innerHTML = parseInt(vals[1]);
    }).catch();
});

document.getElementById("dislike-btn").addEventListener("click", () => {
    let resp = postData("/like?post_id=" + currPost + "&col=dislikes");
    resp.then((value) => {
        let vals = value.msg.split("|");
        document.getElementById("post-likes").innerHTML = parseInt(vals[0]);
        document.getElementById("post-dislikes").innerHTML = parseInt(vals[1]);
    }).catch();
});

//Sign in
document.querySelector(".signin-btn").addEventListener("click", signIn);

// Add keydown event listeners to the input fields
document
    .querySelector("#email-username")
    .addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
            signIn();
        }
    });
document
    .querySelector("#signin-password")
    .addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
            signIn();
        }
    });

// Function to handle sign-in
async function signIn() {
    await getPosts();
    await getUsers();

    const emailUsername = document.querySelector("#email-username");
    const signinPassword = document.querySelector("#signin-password");

    const emailUsernameValue = emailUsername.value.trim().toLowerCase();
    const signinPasswordValue = signinPassword.value.trim();

    // Check if any field is empty
    if (emailUsernameValue === "" || signinPasswordValue === "") {
        const errorMessageElement = document.querySelector(".error-message");
        errorMessageElement.innerText = "Please fill in all fields.";
        errorMessageElement.classList.add("show"); // Show the error message box

        // Shake the empty field(s)
        if (emailUsernameValue === "") {
            shakeField(emailUsername);
        }
        if (signinPasswordValue === "") {
            shakeField(signinPassword);
        }

        return;
    }

    let data = {
        emailUsername: emailUsernameValue,
        password: signinPasswordValue,
    };

    const errorMessageElement = document.querySelector(".error-message");

    postCredentials("/login", data)
        .then((resp) => {
            let vals = resp.msg.split("|");
            currId = parseInt(vals[0]);
            currUsername = vals[1];

            document.querySelector(".profile").innerText = currUsername;

            signinContainer.style.display = "none";
            signupNav.style.display = "none";
            contentWrapper.style.display = "flex";
            logoutNav.style.display = "flex";

            emailUsername.value = "";
            signinPassword.value = "";

            startWS();

            createPosts(allPosts);
            updateUsers();
            updateUI();

            // Clear the error message
            errorMessageElement.innerText = "";
            errorMessageElement.classList.remove("show"); // Hide the error message box
        })
        .catch((error) => {
            const errorMessage = "Username or password is incorrect.";
            errorMessageElement.innerText = errorMessage;
            errorMessageElement.classList.add("show"); // Show the error message box
        });
}

// Function to shake a field
function shakeField(field) {
    field.classList.add("shake");
    setTimeout(() => {
        field.classList.remove("shake");
    }, 500);
}

document.addEventListener("DOMContentLoaded", function () {
    // Sign up/Sign in button + link
    const signupLink = document.querySelector("#signup-link");
    const signinLink = document.querySelector("#signin-link");
    const signupBtn = document.querySelector(".signup-btn");
    const successContainer = document.querySelector(".success-container");

    // Logic for displaying registerContainer and updating button text
    signupLink.addEventListener("click", function () {
        signinContainer.style.display = "none";
        registerContainer.style.display = "flex";
        updateSignupButtonText("SIGN IN");
    });

    // Logic for displaying signinContainer and updating button text
    signinLink.addEventListener("click", function () {
        signinContainer.style.display = "block";
        registerContainer.style.display = "none";
        updateSignupButtonText("SIGN UP");
    });

    // Logic for toggling between sign up and sign in
    signupBtn.addEventListener("click", function () {
        if (signupBtn.innerText === "SIGN UP") {
            signinContainer.style.display = "none";
            registerContainer.style.display = "flex";
            updateSignupButtonText("SIGN IN");
        } else {
            signinContainer.style.display = "block";
            registerContainer.style.display = "none";
            updateSignupButtonText("SIGN UP");
        }
    });

    // Function to update the button text
    function updateSignupButtonText(text) {
        signupBtn.innerText = text;
    }

    // Hide the success container when the "SIGN UP" button is clicked
    signupBtn.addEventListener("click", function () {
        successContainer.style.display = "none";
    });
});

// Register

(function () {
    const registerContainer = document.querySelector(".register-container");
    const signinContainer = document.querySelector(".signin");

    document
        .querySelector(".register-btn")
        .addEventListener("click", function (e) {
            e.preventDefault();

            const fname = document.querySelector("#fname").value;
            const lname = document.querySelector("#lname").value;
            const email = document.querySelector("#email").value;
            const username = document.querySelector("#register-username").value;
            const age = document.querySelector("#age").value;
            const gender = document.querySelector("#gender").value;
            const password = document.querySelector("#register-password").value;

            const errorMessageElement =
                document.querySelector(".error-message2");
            errorMessageElement.innerText = ""; // Clear previous error message

            let isValid = true;

            if (fname === "" || fname.length>24) {
                errorMessageElement.innerText = "Enter a valid firstname. ";
                errorMessageElement.classList.add("show"); // Show the error message box
                isValid = false;
            }

            if (lname === "" || lname.length>24) {
                errorMessageElement.innerText += " Enter a valid lastname. ";
                errorMessageElement.classList.add("show"); // Show the error message box
                isValid = false;
            }

            if (!isValidEmail(email)) {
                errorMessageElement.innerText +=
                    "Enter a valid email address. ";
                errorMessageElement.classList.add("show"); // Show the error message box
                isValid = false;
            }

            if (username === "" || (username.length<4 || username.length>10)) {
                errorMessageElement.innerText += "Enter a username. ";
                errorMessageElement.classList.add("show"); // Show the error message box
                isValid = false;
            }

            // Convertir la valeur en nombre
            const ageNumber = parseInt(age);

            if (
                age === "" ||
                isNaN(ageNumber) ||
                ageNumber < 12 ||
                ageNumber > 100
            ) {
                errorMessageElement.innerText +=
                    "Enter a valid age between 12 and 100.  ";
                errorMessageElement.classList.add("show"); // Show the error message box
                isValid = false;
            }

            if (gender === "") {
                errorMessageElement.innerText += "Enter a gender. ";
                errorMessageElement.classList.add("show"); // Show the error message box
                isValid = false;
            }

            if (password === "") {
                errorMessageElement.innerText += "Enter a password. ";
                errorMessageElement.classList.add("show"); // Show the error message box
                isValid = false;
            }

            if (!isValid) {
                return;
            }

            // Check if password is at least 6 characters long
            if (password.length < 6) {
                errorMessageElement.innerText =
                    "Password should be at least 6 characters long.";
                errorMessageElement.classList.add("show"); // Show the error message box
                return;
            }

            // Check if email is valid using regex
            if (!isValidEmail(email)) {
                errorMessageElement.innerText =
                    "Please enter a valid email address.";
                errorMessageElement.classList.add("show"); // Show the error message box
                return;
            }

            let data = {
                id: 0,
                username: username,
                firstname: fname,
                surname: lname,
                gender: gender,
                email: email,
                dob: age,
                password: password,
            };

            postCredentials("/register", data)
                .then((value) => {
                    // Check if the response has an error property
                    if (value.error) {
                        let customErrorMessage =
                            "The email or username you entered is already taken.";
                        errorMessageElement.innerText = customErrorMessage;
                        errorMessageElement.classList.add("show"); // Show the error message box
                        return;
                    }

                    const msg = value.msg;

                    const form = document.querySelector(".form");
                    // console.log(form,"form");

                    form.reset();
                    // Hide register container
                    registerContainer.style.display = "none";

                    // Show successful registration container
                    const successContainer =
                        document.querySelector(".success-container");
                    successContainer.style.display = "block";

                    // Update success message
                    const successMessage =
                        document.querySelector(".success-message");
                    successMessage.innerText = msg;

                    // Button to reveal sign-in container
                    const signInButton =
                        document.querySelector(".sign-in-button");
                    signInButton.addEventListener("click", function () {
                        successContainer.style.display = "none";
                        signinContainer.style.display = "block";
                    });
                })
                // Catch any errors and display the error message
                .catch((error) => {
                    errorMessageElement.innerText =
                        "The email or username you entered is already taken.";
                    errorMessageElement.classList.add("show"); // Show the error message box
                });
        });

    // Function to check if email is valid
    function isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    // Function to send POST request
    // function postData(url, data) {
    //     return fetch(url, {
    //         method: "POST",
    //         headers: {
    //             "Content-Type": "application/json",
    //         },
    //         body: JSON.stringify(data),
    //     }).then((response) => response.json());
    // }
})();

//New post button
document.querySelector(".new-post-btn").addEventListener("click", function () {
    postsContainer.style.display = "none";
    postContainer.style.display = "none";
    createPostContainer.style.display = "flex";
    topPanel.style.display = "none";
    const title = (document.querySelector("#create-post-title").value = "");
    const body = (document.querySelector("#create-post-body").value = "");
});

//Create new post
document
    .querySelector(".create-post-btn")
    .addEventListener("click", function () {
        const title = document.querySelector("#create-post-title").value.trim();
        const body = document.querySelector("#create-post-body").value.trim();
        const category = document.querySelector(
            "#create-post-categories"
        ).value;
        const errorMessageElement = document.querySelector(".error-message3");
        let isValid = true;
        if (title === "") {
            errorMessageElement.innerText = "Tittle must not null. ";
            console.log(errorMessageElement.value);
            errorMessageElement.classList.add("show"); // Show the error message box
            errorMessageElement.style.display = "flex";
            setTimeout(function () {
                // Supprime la classe "show"
                errorMessageElement.style.display = "none";
            }, 5000);
            isValid = false;
        } else if (body === "") {
            errorMessageElement.innerText = "Please write something. ";
            errorMessageElement.classList.add("show"); // Show the error message box
            errorMessageElement.style.display = "flex";
            setTimeout(function () {
                // Supprime la classe "show"
                errorMessageElement.style.display = "none";
            }, 5000);
            isValid = false;
        }
        if (!isValid) {
            return;
        }
        let data = {
            id: 0,
            user_id: 0,
            category: category,
            title: title,
            content: body,
            date: "",
            likes: 0,
            dislikes: 0,
        };

        var msg;
        let resp = postData("/post", data);
        resp.then(async (value) => {
            msg = value.msg;

            await getPosts();
            createPosts(allPosts);

            sendMsg(conn, 0, { value: "New Post" }, "post");

            createPostContainer.style.display = "none";
            postsContainer.style.display = "flex";
            topPanel.style.display = "flex";
        });
    });

//Comments
document
    .querySelector(".send-comment-btn")
    .addEventListener("click", sendComment);
document
    .querySelector("#comment-input")
    .addEventListener("keydown", function (event) {
        if (event.keyCode === 13) {
            sendComment();
        }
    });

function sendComment() {
    let comment = document.querySelector("#comment-input").value.trim();
    if (comment === "") {
        const errorMessageElement2 = document.getElementById("error-message4");
        errorMessageElement2.innerText = "Please write something. ";
        errorMessageElement2.classList.add("show"); // Show the error message box
        errorMessageElement2.style.display = "flex";
        setTimeout(function () {
            // Supprime la classe "show"
            errorMessageElement2.style.display = "none";
        }, 5000);
        return;
    }
    commentsdata = {
        id: 0,
        post_id: currPost,
        user_id: currId,
        content: comment,
        date: "",
    };
    console.log(commentsdata);

    let resp = postData("/comment", commentsdata);
    resp.then(async () => {
        document.querySelector("#comment-input").value = "";

        await getComments(currPost);
        document.getElementById("post-comments").innerHTML =
            currComments === null
                ? "0 Comments"
                : currComments.length + " Comments";
        createComments(currComments);
    });
}

//Go back to home page when click on logo + back button
document.querySelector(".logo").addEventListener("click", home);
document.querySelector(".back").addEventListener("click", home);
document.querySelector("#back-btn").addEventListener("click", home);

async function home() {
    selectCategories = document.getElementById("categories");
    selectCategories.selectedIndex = 0;

    await getPosts();
    createPosts(allPosts);

    createPostContainer.style.display = "none";
    postContainer.style.display = "none";
    postsContainer.style.display = "flex";
    topPanel.style.display = "flex";
    newPostNotif.style.display = "none";
}

newPostNotif.addEventListener("click", async function () {
    await getPosts();
    createPosts(allPosts);
    newPostNotif.style.display = "none";
    window.scrollTo(0, 0);
});

function closeWS() {
    if (conn.readyState === WebSocket.OPEN) {
        conn.close();
    }
}

//Log out btn
document.querySelector(".logout-btn").addEventListener("click", function () {
    var msg;
    var chatWrapper = document.querySelector(".chat-wrapper");
    if (chatWrapper) {
        chatWrapper.style.display = "none";
    }
    let resp = postData("/logout");
    resp.then((value) => {
        msg = value.msg;
        console.log(msg);

        signinContainer.style.display = "block";
        registerContainer.style.display = "none";
        contentWrapper.style.display = "none";
        signupNav.style.display = "flex";
        logoutNav.style.display = "none";
        resetScroll();

        closeWS();
    });
});
