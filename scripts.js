// --- 초기화 및 관리자 설정 ---
let db = JSON.parse(localStorage.getItem('hp_users'));
if (!db || !db['전진모']) {
    localStorage.clear();
    db = {
        '전진모': { pw: '1234', name: '전진모 (개발자)', pic: '🧙‍♂️', bio: '시스템을 관리하는 전능한 개발자입니다.' }
    };
    localStorage.setItem('hp_users', JSON.stringify(db));
    localStorage.setItem('hp_posts', JSON.stringify([]));
}

let currentUser = null;
let pastedImageUrl = null;
let currentChatPartner = "";
let currentFilterDate = null; // 날짜 필터용 변수

// --- 로그인/회원가입 ---
function signup() {
    const id = document.getElementById('auth-id').value.trim();
    const pw = document.getElementById('auth-pw').value.trim();
    if(!id || !pw) return alert('입력하세요!');
    const users = JSON.parse(localStorage.getItem('hp_users'));
    if(users[id]) return alert('중복 아이디');
    users[id] = { pw: pw, name: id, pic: '🧙‍♂️', bio: '안녕하세요!' };
    localStorage.setItem('hp_users', JSON.stringify(users));
    alert('가입 완료!');
}

function login() {
    const id = document.getElementById('auth-id').value.trim();
    const pw = document.getElementById('auth-pw').value.trim();
    const users = JSON.parse(localStorage.getItem('hp_users'));
    if(users[id] && users[id].pw === pw) {
        currentUser = id;
        document.getElementById('auth-overlay').style.display = 'none';
        document.getElementById('main-content').style.display = 'block';
        initPage();
    } else alert('로그인 실패');
}

function logout() { location.reload(); }

// --- 페이지 초기화 ---
function initPage() {
    const container = document.getElementById('slideshow-container');
    let idx = 0;
    setInterval(() => {
        idx = (idx + 1) % 3;
        container.style.transform = `translateX(-${idx * 33.333}%)`;
    }, 3000);
    renderPosts();
    setInterval(renderPosts, 2000); // 실시간 갱신
}

// --- 프로필 관리 및 타인 프로필 보기 ---
function openMyProfileModal() {
    const user = JSON.parse(localStorage.getItem('hp_users'))[currentUser];
    document.getElementById('my-name-input').value = user.name;
    document.getElementById('my-bio-input').value = user.bio;
    document.getElementById('my-profile-preview').src = user.pic.length > 5 ? user.pic : '';
    document.getElementById('my-profile-modal').style.display = 'flex';
}

function closeMyProfileModal() { document.getElementById('my-profile-modal').style.display = 'none'; }

document.getElementById('my-profile-file').onchange = function(e) {
    const reader = new FileReader();
    reader.onload = (ev) => {
        document.getElementById('my-profile-preview').src = ev.target.result;
    };
    reader.readAsDataURL(e.target.files[0]);
};

function saveMyProfile() {
    const users = JSON.parse(localStorage.getItem('hp_users'));
    users[currentUser].name = document.getElementById('my-name-input').value;
    users[currentUser].bio = document.getElementById('my-bio-input').value;
    const newPic = document.getElementById('my-profile-preview').src;
    if(newPic) users[currentUser].pic = newPic;
    const newPw = document.getElementById('my-pw-input').value;
    if(newPw) users[currentUser].pw = newPw;
    localStorage.setItem('hp_users', JSON.stringify(users));
    alert('저장됨');
    closeMyProfileModal();
}

function openProfileModal(authorId) {
    if(authorId === currentUser) return openMyProfileModal();
    currentChatPartner = authorId;
    
    const users = JSON.parse(localStorage.getItem('hp_users'));
    const info = users[authorId] || { name: authorId, pic: '🧙‍♂️', bio: '정보가 없습니다.' };
    
    const imgDiv = document.getElementById('profile-modal-img');
    imgDiv.innerHTML = info.pic.length > 5 ? `<img src="${info.pic}" style="width:100px; height:100px; border-radius:50%; object-fit:cover; border:3px solid #d4c5b0;">` : info.pic;
    
    document.getElementById('profile-modal-name').textContent = info.name;
    document.getElementById('profile-modal-bio').textContent = info.bio;
    
    // --- 해당 유저가 작성한 게시글 불러오기 ---
    const allPosts = JSON.parse(localStorage.getItem('hp_posts')) || [];
    const userPosts = allPosts.filter(p => p.author === authorId).reverse();
    const userPostsContainer = document.getElementById('profile-user-posts');
    
    userPostsContainer.innerHTML = '<h4 style="margin:0 0 10px 0; color:#3e2f1c;">📜 이 마법사가 남긴 기록</h4>';
    
    if (userPosts.length === 0) {
        userPostsContainer.innerHTML += '<p style="font-size:0.85em; color:gray;">아직 남긴 기록이 없습니다.</p>';
    } else {
        userPosts.forEach(post => {
            const postDate = new Date(post.id).toLocaleString();
            userPostsContainer.innerHTML += `
                <div style="background:#fffcf5; padding:10px; margin-bottom:10px; border-radius:6px; border:1px solid #e0d5c1;">
                    <h5 style="margin:0 0 5px 0; color:#3e2f1c;">${post.title}</h5>
                    <p style="margin:0 0 8px 0; font-size:0.9em; color:#333;">${post.content}</p>
                    <span style="font-size:0.75em; color:#999;">${postDate}</span>
                </div>
            `;
        });
    }
    document.getElementById('profile-modal').style.display = 'flex';
}
function closeProfileModal() { document.getElementById('profile-modal').style.display = 'none'; }


// --- 날짜 필터 (타임 터너) 기능 ---
function filterPostsByDate() {
    const dateInput = document.getElementById('date-filter').value;
    currentFilterDate = dateInput || null;
    renderPosts();
}

function clearDateFilter() {
    document.getElementById('date-filter').value = '';
    currentFilterDate = null;
    renderPosts();
}

// --- 게시판 기능 ---
function renderPosts() {
    const posts = JSON.parse(localStorage.getItem('hp_posts')) || [];
    const container = document.getElementById('post-container');
    const users = JSON.parse(localStorage.getItem('hp_users'));
    container.innerHTML = '';
    
    let filteredPosts = posts;
    
    // 날짜 필터가 적용된 경우 해당 날짜의 글만 추출
    if (currentFilterDate) {
        filteredPosts = posts.filter(post => {
            // YYYY-MM-DD 형태로 변환하여 비교
            const postDateStr = new Date(post.id).toLocaleDateString('en-CA'); // 'en-CA' 포맷이 YYYY-MM-DD 입니다.
            return postDateStr === currentFilterDate;
        });
    }
    
    if (filteredPosts.length === 0) {
        container.innerHTML = '<p style="text-align:center; color:gray; padding:20px;">선택한 조건에 해당하는 기록이 없습니다.</p>';
        return;
    }
    
    filteredPosts.slice().reverse().forEach(post => {
        const div = document.createElement('div');
        div.className = 'post';
        const isOwner = post.author === currentUser || currentUser === '전진모';
        const author = users[post.author] || { name: '알 수 없음', pic: '🧙‍♂️' };
        
        let picHtml = author.pic.length > 5 ? `<img src="${author.pic}" class="profile-img" onclick="openProfileModal('${post.author}')">` : `<span style="font-size:40px; cursor:pointer;" onclick="openProfileModal('${post.author}')">${author.pic}</span>`;
        
        div.innerHTML = `
            <div class="post-header">
                ${picHtml}
                <div>
                    <span class="author-badge" onclick="openProfileModal('${post.author}')">${author.name}</span>
                    <h4 style="margin:5px 0;">${post.title}</h4>
                    <span style="font-size:0.75em; color:gray;">${new Date(post.id).toLocaleString()}</span>
                </div>
            </div>
            <p>${post.content}</p>
            ${post.image ? `<img src="${post.image}" style="width:100%; border-radius:5px;">` : ''}
            <div class="post-btns">
                ${isOwner ? `<button class="delete-btn" onclick="deletePost(${post.id})">삭제</button>` : ''}
            </div>
        `;
        container.appendChild(div);
    });
}

function deletePost(id) {
    if(confirm("이 기록을 삭제하시겠습니까?")) {
        let posts = JSON.parse(localStorage.getItem('hp_posts'));
        posts = posts.filter(p => p.id !== id);
        localStorage.setItem('hp_posts', JSON.stringify(posts));
        renderPosts();
    }
}

// 게시글 이미지 복붙
document.getElementById('post-content').onpaste = function(e) {
    const item = e.clipboardData.items[0];
    if (item && item.type.indexOf('image') !== -1) {
        const reader = new FileReader();
        reader.onload = (ev) => {
            pastedImageUrl = ev.target.result;
            document.getElementById('image-preview').src = pastedImageUrl;
            document.getElementById('image-preview-container').style.display = 'block';
        };
        reader.readAsDataURL(item.getAsFile());
    }
};

document.getElementById('submit-btn').onclick = function() {
    const title = document.getElementById('post-title').value;
    const content = document.getElementById('post-content').value;
    if(!title || !content) return;
    const posts = JSON.parse(localStorage.getItem('hp_posts')) || [];
    posts.push({ id: Date.now(), title, content, author: currentUser, image: pastedImageUrl });
    localStorage.setItem('hp_posts', JSON.stringify(posts));
    document.getElementById('post-title').value = '';
    document.getElementById('post-content').value = '';
    pastedImageUrl = null;
    document.getElementById('image-preview-container').style.display = 'none';
    renderPosts();
};

// --- 알림/채팅/친구 기본 로직 ---
function toggleNotifications() {
    const drop = document.getElementById('noti-dropdown');
    drop.style.display = drop.style.display === 'block' ? 'none' : 'block';
}

function openFriendListModal() { 
    document.getElementById('friend-modal').style.display = 'flex';
    const ul = document.getElementById('friend-list-ul');
    ul.innerHTML = '<li style="padding:10px; font-size:0.8em; color:gray;">게시글 작성자의 프로필을 눌러 친구가 되어보세요!</li>';
}
function closeFriendModal() { document.getElementById('friend-modal').style.display = 'none'; }
function closeChatModal() { document.getElementById('chat-modal').style.display = 'none'; }
function addFriendFromProfile() { alert('친구 요청이 전송되었습니다!'); closeProfileModal(); }
function openChatRoom() { alert('채팅 기능 준비중입니다!'); closeProfileModal(); }