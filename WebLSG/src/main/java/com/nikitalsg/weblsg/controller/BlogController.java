package com.nikitalsg.weblsg.controller;

import com.nikitalsg.weblsg.model.Post;
import com.nikitalsg.weblsg.model.User;
import com.nikitalsg.weblsg.service.PostService;
import com.nikitalsg.weblsg.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;

import java.util.Optional;

@Controller
public class BlogController {

    @Autowired
    private PostService postService;

    @Autowired
    private UserService userService;

    @GetMapping("/")
    public String home(Model model, Authentication authentication) {
        model.addAttribute("posts", postService.getAllPosts());
        model.addAttribute("isAdmin", isAdmin(authentication));
        model.addAttribute("title", "Главная - Мой Влог");
        return "index";
    }

    // ДОБАВЬТЕ ЭТОТ МЕТОД!
    @GetMapping("/posts")
    public String allPosts(Model model, Authentication authentication) {
        model.addAttribute("posts", postService.getAllPosts());
        model.addAttribute("isAdmin", isAdmin(authentication));
        return "posts"; // Это должен быть файл posts.html
    }

    @GetMapping("/post/{id}")
    public String viewPost(@PathVariable Long id, Model model, Authentication authentication) {
        Optional<Post> postOpt = postService.getPostById(id);
        if (postOpt.isPresent()) {
            model.addAttribute("post", postOpt.get());
        }
        model.addAttribute("isAdmin", isAdmin(authentication));
        return "post"; // Исправьте на "post" (не "posts")
    }

    @PostMapping("/posts")
    public String createPost(@RequestParam String title,
                             @RequestParam String content,
                             Authentication authentication) {
        if (!isAdmin(authentication)) {
            return "redirect:/";
        }

        String username = authentication.getName();
        User author = userService.findByUsername(username).orElse(null);
        if (author != null) {
            Post post = new Post(title, content);
            post.setAuthor(author);
            postService.savePost(post);
        }

        return "redirect:/";
    }

    @DeleteMapping("/posts/{id}")
    @ResponseBody
    public String deletePost(@PathVariable Long id, Authentication authentication) {
        if (!isAdmin(authentication)) {
            return "error";
        }

        try {
            postService.deletePost(id);
            return "success";
        } catch (Exception e) {
            return "error";
        }
    }

    private boolean isAdmin(Authentication authentication) {
        return authentication != null && authentication.isAuthenticated() &&
                authentication.getAuthorities().stream()
                        .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
    }
}