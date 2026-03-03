// Chart for "Grafik 3" - Top Coursera Skills in Job Postings
let courseraSkillsData = null;
let courseraChartDrawn = false;
let highlightTransitionShown = false;

function drawCourseBarsChart(svgContainer, containerWidth, containerHeight, highlightMode) {
    // If chart already exists, just update the highlighting
    if (courseraChartDrawn) {
        updateCourseraHighlighting(svgContainer, highlightMode);
        return;
    }

    // First-time drawing, clear and create chart
    clearSVG(svgContainer);

    const margin = {top: 50, right: 160, bottom: 50, left: 150};
    const width = containerWidth - margin.left - margin.right;
    const height = containerHeight - margin.top - margin.bottom;

    // Create a group element for the chart content
    const chartG = svgContainer.append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);
    
    // Add chart title
    chartG.append("text")
        .attr("class", "chart-title")
        .attr("x", width / 2)
        .attr("y", -20)
        .attr("text-anchor", "middle")
        .style("font-size", "18px")
        .style("font-weight", "bold")
        .text("Coursera Top Skills in Stellenanzeigen");

    // Load data
    d3.json("data/d3_top_skills_jobpostings_Coursera.json", function(error, rawData) {
        if (error) {
            console.error("Error loading Coursera skills data:", error);
            chartG.append("text")
                .text("Error loading data.")
                .attr("x", width/2)
                .attr("y", height/2)
                .attr("text-anchor", "middle")
                .attr("fill", "red");
            return;
        }

        if (!rawData || rawData.length === 0 || !rawData[0]) {
            console.error("Coursera skills data is empty or invalid.");
            return;
        }

        // Convert object to array format
        courseraSkillsData = Object.entries(rawData[0]).map(([skill, count]) => ({
            skill: skill,
            count: count
        })).sort((a, b) => b.count - a.count).slice(0, 15); // Sort by count descending, only take top 15

        // Define top 5 skills
        const top5Skills = courseraSkillsData.slice(0, 5).map(d => d.skill);

        // Y axis is now for categories (skills)
        const y = d3.scaleBand()
            .range([0, height])
            .domain(courseraSkillsData.map(d => d.skill))
            .padding(0.2);

        chartG.append("g")
            .attr("class", "y-axis")
            .call(d3.axisLeft(y))
            .selectAll("text")
                .style("font-size", "12px");

        // X axis is now for values (count)
        const x = d3.scaleLinear()
            .domain([0, d3.max(courseraSkillsData, d => d.count) * 1.05]) // Add 5% padding
            .range([0, width]);

        chartG.append("g")
            .attr("transform", `translate(0,${height})`)
            .attr("class", "x-axis")
            .call(d3.axisBottom(x));

        // X axis label
        chartG.append("text")
            .attr("x", width / 2)
            .attr("y", height + 40)
            .attr("text-anchor", "middle")
            .style("font-size", "14px")
            .text("Anzahl Nennungen");

        // Bars - start with a neutral color
        chartG.selectAll(".bar")
            .data(courseraSkillsData)
            .enter()
            .append("rect")
                .attr("class", "bar")
                .attr("y", d => y(d.skill))
                .attr("height", y.bandwidth())
                .attr("fill", "#4a90e2") // Changed from #69b3a2 to blue
                .attr("x", 0) // Start at left edge
                .attr("width", 0) // Start with width 0
                .transition()
                .duration(800)
                .attr("width", d => x(d.count))
                .delay((d, i) => i * 50);

        // Add value labels at end of bars
        chartG.selectAll(".value-label")
            .data(courseraSkillsData)
            .enter()
            .append("text")
                .attr("class", "value-label")
                .attr("x", d => x(d.count) + 5)
                .attr("y", d => y(d.skill) + y.bandwidth()/2)
                .attr("dy", "0.35em")
                .attr("text-anchor", "start")
                .style("font-size", "11px")
                .style("opacity", 0)
                .text(d => d.count)
                .transition()
                .duration(800)
                .style("opacity", 1)
                .delay((d, i) => i * 50 + 300);

        // Add empty legend container
        const legend = chartG.append("g")
            .attr("class", "legend")
            .attr("transform", `translate(${width + 20}, 0)`);

        // Add tooltip functionality
        chartG.selectAll(".bar")
            .on("mouseover", function(d) {
                const tooltip = d3.select(".tooltip");
                tooltip.transition().duration(200).style("opacity", 1);
                tooltip.html(`<strong>${d.skill}</strong><br>Anzahl: ${d.count}`)
                    .style("left", (d3.event.pageX + 10) + "px")
                    .style("top", (d3.event.pageY - 28) + "px");
                    
                // Highlight the bar
                d3.select(this)
                    .transition()
                    .duration(200)
                    .style("opacity", 0.8)
                    .style("stroke", "#333")
                    .style("stroke-width", 2);
            })
            .on("mouseout", function() {
                const tooltip = d3.select(".tooltip");
                tooltip.transition().duration(500).style("opacity", 0);
                
                // Restore bar style
                d3.select(this)
                    .transition()
                    .duration(200)
                    .style("opacity", 1)
                    .style("stroke", "none");
            });

        // Set flag that chart has been drawn
        courseraChartDrawn = true;
        
        // Apply initial highlighting if specified
        if (highlightMode) {
            setTimeout(() => {
                updateCourseraHighlighting(svgContainer, highlightMode);
            }, 8000);
        }

    });
}

// Function to update highlighting without redrawing the chart
function updateCourseraHighlighting(svgContainer, highlightMode) {
    // Define soft skills and hard skills for highlighting
    const softSkills = [
        "zusammenarbeit", "planung", "führung", "communication", 
        "kommunikation", "collaboration", "problemlösung", 
        "planning", "strategy", "strategie"
    ];
    
    const hardSkills = [
        "cloud", "marketing", "projektmanagement", "finance", 
        "python", "programmierung", "buchhaltung", "finanzen", 
        "accounting", "risk management"
    ];
    
    // Define top 5 skills
    const top5Skills = courseraSkillsData.slice(0, 5).map(d => d.skill);
    
    // Clear existing legend
    const legend = svgContainer.select(".legend");
    legend.selectAll("*").remove();
    
    // Track if this is the first time we're showing the highlight
    const isFirstHighlight = !highlightTransitionShown && (highlightMode === 'softVsHard' || highlightMode === 'top5');
    // Note: 'mentioned' highlight mode is excluded from special first-time transitions
    
    if (highlightMode === 'softVsHard') {
        // First highlight just the bars
        svgContainer.selectAll(".bar")
            .transition()
            .duration(500)
            .attr("fill", d => {
                if (softSkills.includes(d.skill)) return "#4a90e2"; // Blue for soft skills
                if (hardSkills.includes(d.skill)) return "#e67e22"; // Orange for hard skills
                return "#cccccc"; // Gray for others
            });
            
        // Then, if it's the first time, do a special transition for the y-axis labels
        if (isFirstHighlight) {
            // Add a slight delay before animating the text
            setTimeout(() => {
                // Animate the labels
                svgContainer.selectAll(".y-axis text")
                    .transition()
                    .duration(800)
                    .style("font-weight", d => {
                        if (softSkills.includes(d)) return "bold";
                        return "normal";
                    })
                    .style("fill", d => {
                        if (softSkills.includes(d)) return "#4a90e2";
                        if (hardSkills.includes(d)) return "#e67e22";
                        return "#666";
                    });
                    
                // Update the flag so we don't repeat this animation
                highlightTransitionShown = true;
            }, 800);
        }
        
        // Add legend for skill types
        legend.append("rect")
            .attr("x", 0)
            .attr("y", 0)
            .attr("width", 12)
            .attr("height", 12)
            .attr("fill", "#4a90e2");
            
        legend.append("text")
            .attr("x", 20)
            .attr("y", 10)
            .text("Soft Skills")
            .style("font-size", "12px")
            .attr("alignment-baseline", "middle");
        
        legend.append("rect")
            .attr("x", 0)
            .attr("y", 20)
            .attr("width", 12)
            .attr("height", 12)
            .attr("fill", "#e67e22");
            
        legend.append("text")
            .attr("x", 20)
            .attr("y", 30)
            .text("Hard Skills")
            .style("font-size", "12px")
            .attr("alignment-baseline", "middle");
    } 
    else if (highlightMode === 'top5') {
        // Apply color highlighting for top 5 skills
        svgContainer.selectAll(".bar")
            .transition()
            .duration(500)
            .attr("fill", d => top5Skills.includes(d.skill) ? "#2ecc71" : "#cccccc");
        
        // Add legend for top 5
        legend.append("rect")
            .attr("x", 0)
            .attr("y", 0)
            .attr("width", 12)
            .attr("height", 12)
            .attr("fill", "#2ecc71");
            
        legend.append("text")
            .attr("x", 20)
            .attr("y", 10)
            .text("Top 5 Skills")
            .style("font-size", "12px")
            .attr("alignment-baseline", "middle");
    }
    else if (highlightMode === 'mentioned') {
        // Instead of highlighting mentioned skills, keep all bars blue
        svgContainer.selectAll(".bar")
            .transition()
            .duration(500)
            .attr("fill", "#4a90e2"); // Use blue for all bars
    
        // Reset text styling
        svgContainer.selectAll(".y-axis text")
            .transition()
            .duration(500)
            .style("font-weight", "normal")
            .style("fill", "#000");
    
        // Don't add a legend since we're not highlighting anything specific
        legend.selectAll("*").remove();
    }
    else {
        // Reset to default blue coloring
        svgContainer.selectAll(".bar")
            .transition()
            .duration(500)
            .attr("fill", "#4a90e2"); // Changed from #69b3a2 to blue
    
        // Reset text styling
        svgContainer.selectAll(".y-axis text")
            .transition()
            .duration(500)
            .style("font-weight", "normal")
            .style("fill", "#000");
    }
}
